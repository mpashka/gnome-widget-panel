// @ts-nocheck
// @tag:widget-app-notifications
//
// StatusNotifierItem host: the items the StatusNotifierWatcher knows and their
// properties, read over D-Bus. No UI. Protocol and lifecycle: README.md.

import GLib from 'gi://GLib';
import Gio from 'gi://Gio';

import {parseItemEntry} from './sniPixmap.js';

Gio._promisify(Gio.DBusConnection.prototype, 'call', 'call_finish');

const WATCHER_NAME = 'org.kde.StatusNotifierWatcher';
const WATCHER_PATH = '/StatusNotifierWatcher';
const ITEM_INTERFACE = 'org.kde.StatusNotifierItem';
const PROPERTIES_INTERFACE = 'org.freedesktop.DBus.Properties';
const CALL_TIMEOUT_MS = 5000;


export function isCancelled(error) {
    return error?.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED) ?? false;
}


export function isUnknownMethod(error) {
    return error?.matches?.(Gio.DBusError, Gio.DBusError.UNKNOWN_METHOD) ?? false;
}


/**
 * Follows the watcher on `bus` and reports every item it lists:
 * `listener.onItemChanged(state)` after each property read (the first one
 * included), `listener.onItemRemoved(entry)` once the item is gone. `state` is
 * what `readItemState` returns; `entry` is the watcher's string for the item.
 */
export class SniHost {
    constructor(bus, listener) {
        this._bus = bus;
        this._listener = listener;
        this._items = new Map();
        this._watcherCancellable = null;

        this._watcherSignalId = bus.signal_subscribe(
            WATCHER_NAME,
            WATCHER_NAME,
            null,
            WATCHER_PATH,
            null,
            Gio.DBusSignalFlags.NONE,
            (_bus, _sender, _path, _interface, signal, params) =>
                this._onWatcherSignal(signal, params)
        );
        this._watchId = Gio.bus_watch_name_on_connection(
            bus,
            WATCHER_NAME,
            Gio.BusNameWatcherFlags.NONE,
            () => this._readRegisteredItems(),
            () => this._forgetAllItems()
        );
    }

    async activate(entry, x, y, timestamp) {
        const item = this._items.get(entry);
        if (!item)
            return;
        await this._provideActivationToken(item, timestamp);
        await this._callItem(item, 'Activate', new GLib.Variant('(ii)', [x, y]));
    }

    async call(entry, method, params) {
        const item = this._items.get(entry);
        if (item)
            await this._callItem(item, method, params);
    }

    destroy() {
        if (this._watchId) {
            Gio.bus_unwatch_name(this._watchId);
            this._watchId = 0;
        }
        if (this._watcherSignalId) {
            this._bus.signal_unsubscribe(this._watcherSignalId);
            this._watcherSignalId = 0;
        }
        this._watcherCancellable?.cancel();
        this._watcherCancellable = null;
        for (const item of this._items.values())
            this._releaseItem(item);
        this._items.clear();
        this._listener = null;
    }

    async _readRegisteredItems() {
        this._watcherCancellable?.cancel();
        const cancellable = new Gio.Cancellable();
        this._watcherCancellable = cancellable;
        let entries;
        try {
            const reply = await this._bus.call(
                WATCHER_NAME,
                WATCHER_PATH,
                PROPERTIES_INTERFACE,
                'Get',
                new GLib.Variant('(ss)', [WATCHER_NAME, 'RegisteredStatusNotifierItems']),
                new GLib.VariantType('(v)'),
                Gio.DBusCallFlags.NONE,
                CALL_TIMEOUT_MS,
                cancellable
            );
            entries = reply.get_child_value(0).get_variant().deepUnpack();
        } catch (e) {
            if (!isCancelled(e))
                console.warn(`app-notifications: cannot read the StatusNotifierWatcher items: ${e.message}`);
            return;
        }
        if (cancellable.is_cancelled())
            return;
        for (const entry of entries)
            this._addItem(entry);
    }

    _onWatcherSignal(signal, params) {
        const [entry] = params.deepUnpack();
        if (signal === 'StatusNotifierItemRegistered')
            this._addItem(entry);
        else if (signal === 'StatusNotifierItemUnregistered')
            this._removeItem(entry);
    }

    _addItem(entry) {
        if (this._items.has(entry))
            return;
        const address = parseItemEntry(entry);
        if (!address) {
            console.warn(`app-notifications: ignoring the unreadable StatusNotifierItem entry '${entry}'`);
            return;
        }
        const item = {
            entry,
            ...address,
            cancellable: new Gio.Cancellable(),
            reading: false,
            stale: false,
            activationTokenUnsupported: false,
            title: '',
            signalId: 0,
        };
        // SNI has no PropertiesChanged: every item signal (NewIcon, NewStatus,
        // NewToolTip, ...) means "read me again".
        item.signalId = this._bus.signal_subscribe(
            address.busName,
            ITEM_INTERFACE,
            null,
            address.objectPath,
            null,
            Gio.DBusSignalFlags.NONE,
            () => this._readItem(item)
        );
        this._items.set(entry, item);
        this._readItem(item);
    }

    _removeItem(entry) {
        const item = this._items.get(entry);
        if (!item)
            return;
        this._items.delete(entry);
        this._releaseItem(item);
        this._listener?.onItemRemoved(entry);
    }

    _forgetAllItems() {
        this._watcherCancellable?.cancel();
        this._watcherCancellable = null;
        for (const entry of [...this._items.keys()])
            this._removeItem(entry);
    }

    _releaseItem(item) {
        item.cancellable.cancel();
        if (item.signalId) {
            this._bus.signal_unsubscribe(item.signalId);
            item.signalId = 0;
        }
    }

    // A burst of signals costs one read in flight plus one after it.
    async _readItem(item) {
        if (item.reading) {
            item.stale = true;
            return;
        }
        item.reading = true;
        let state = null;
        try {
            const reply = await this._bus.call(
                item.busName,
                item.objectPath,
                PROPERTIES_INTERFACE,
                'GetAll',
                new GLib.Variant('(s)', [ITEM_INTERFACE]),
                new GLib.VariantType('(a{sv})'),
                Gio.DBusCallFlags.NONE,
                CALL_TIMEOUT_MS,
                item.cancellable
            );
            state = readItemState(item, reply.get_child_value(0));
        } catch (e) {
            if (isCancelled(e))
                return;
            console.warn(`app-notifications: cannot read the properties of ${item.entry}: ${e.message}`);
        }
        item.reading = false;
        if (item.cancellable.is_cancelled())
            return;
        if (state) {
            item.title = state.title;
            this._listener?.onItemChanged(state);
        }
        if (item.stale) {
            item.stale = false;
            this._readItem(item);
        }
    }

    // Without the token the app may not raise its window on Wayland; an app
    // that predates the method answers UnknownMethod once and is not asked again.
    async _provideActivationToken(item, timestamp) {
        if (item.activationTokenUnsupported)
            return;
        const context = global.create_app_launch_context(timestamp, -1);
        const appInfo = Gio.AppInfo.create_from_commandline(
            'true',
            item.title || item.busName,
            Gio.AppInfoCreateFlags.SUPPORTS_STARTUP_NOTIFICATION
        );
        const token = context.get_startup_notify_id(appInfo, []);
        try {
            await this._callItem(item, 'ProvideXdgActivationToken', new GLib.Variant('(s)', [token]));
        } catch (e) {
            context.launch_failed(token);
            if (isUnknownMethod(e))
                item.activationTokenUnsupported = true;
            else if (!isCancelled(e))
                console.warn(`app-notifications: ${item.entry} refused an activation token: ${e.message}`);
        }
    }

    _callItem(item, method, params) {
        return this._bus.call(
            item.busName,
            item.objectPath,
            ITEM_INTERFACE,
            method,
            params,
            null,
            Gio.DBusCallFlags.NONE,
            CALL_TIMEOUT_MS,
            item.cancellable
        );
    }
}


function readItemState(item, dict) {
    const props = dict.deepUnpack();
    const text = key => {
        const value = props[key];
        const type = value?.get_type_string();
        return type === 's' || type === 'o' ? value.unpack() : '';
    };
    const pixmaps = key => {
        const value = props[key];
        return value?.get_type_string() === 'a(iiay)' && value.n_children() > 0
            ? value
            : null;
    };
    const toolTip = props.ToolTip?.get_type_string() === '(sa(iiay)ss)'
        ? props.ToolTip
        : null;
    return {
        entry: item.entry,
        busName: item.busName,
        objectPath: item.objectPath,
        status: text('Status') || 'Active',
        title: text('Title') || text('Id'),
        toolTipTitle: toolTip ? toolTip.get_child_value(2).unpack() : '',
        toolTipBody: toolTip ? toolTip.get_child_value(3).unpack() : '',
        iconName: text('IconName'),
        iconThemePath: text('IconThemePath'),
        iconPixmap: pixmaps('IconPixmap'),
        attentionIconName: text('AttentionIconName'),
        attentionIconPixmap: pixmaps('AttentionIconPixmap'),
        itemIsMenu: props.ItemIsMenu?.get_type_string() === 'b'
            ? props.ItemIsMenu.unpack()
            : false,
    };
}
