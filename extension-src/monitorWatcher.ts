// @ts-nocheck
// @tag:presets
//
// Switches the preset when the set of connected monitors changes. Owned by the
// extension, not the panel, so docking behind a locked screen counts too. See
// ../docs/implementation/presets.md, "Switching by monitor set".

import GLib from 'gi://GLib';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {loadWidgetConfig} from './configStore.js';
import {monitorModel, monitorSetName} from './monitors.js';
import {NO_PRESET, activatePreset, loadPresetStore} from './presetStore.js';
import {presetForMonitors} from './presets.js';

// Docking and waking up report several intermediate sets within a second or so.
const SETTLE_MS = 2000;


function describe(monitor) {
    return monitorModel({
        vendor: monitor.get_vendor(),
        product: monitor.get_product(),
        connector: monitor.get_connector(),
        builtin: monitor.is_builtin(),
    });
}


// Older Shells do not expose Meta.Monitor to extensions: no names there, so
// nothing switches and the panel snaps on the monitor it is on.
function monitorManager() {
    const manager = global.backend.get_monitor_manager?.();
    return typeof manager?.get_logical_monitors === 'function' ? manager : null;
}


function connectedModels() {
    const monitors = monitorManager()?.get_monitors() ?? [];
    return monitors.filter(m => m.is_active()).map(describe);
}


/** Model of the monitor with this display index, '' when it is not known. */
export function modelAt(index) {
    const logical = monitorManager()
        ?.get_logical_monitors()
        .find(m => m.get_number() === index);
    const monitor = logical?.get_monitors()[0];
    return monitor ? describe(monitor) : '';
}


/** Display index of a monitor of this model, `current` when there is none. */
export function indexOfModel(model, current) {
    if (!model || modelAt(current) === model)
        return current;
    const logical = monitorManager()
        ?.get_logical_monitors()
        .find(m => m.get_monitors().some(monitor => describe(monitor) === model));
    return logical ? logical.get_number() : current;
}


function leavesPresetWhenUnknown(settings) {
    return loadWidgetConfig(settings).plugins.some(
        item =>
            item.id === 'unknown-monitors' &&
            item.enabled &&
            item.options?.onUnknown === 'no-preset'
    );
}



export class MonitorWatcher {
    constructor(settings) {
        this._settings = settings;
        this._settleId = 0;
        this._readModels = connectedModels;
        this._changedId = Main.layoutManager.connect('monitors-changed', () =>
            this._scheduleSync()
        );
        this._sync();
    }

    _scheduleSync() {
        if (this._settleId)
            GLib.Source.remove(this._settleId);
        this._settleId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, SETTLE_MS, () => {
            this._settleId = 0;
            this._sync();
            return GLib.SOURCE_REMOVE;
        });
    }

    // The last set is stored, so neither a relogin nor an unlock at the same
    // desk overrides a preset chosen by hand.
    _sync() {
        try {
            const name = monitorSetName(this._readModels());
            const previous = this._settings.get_string('monitor-set');
            if (!name || name === previous)
                return;
            const store = loadPresetStore(this._settings);
            const bound = presetForMonitors(store, name);
            if (bound)
                activatePreset(this._settings, bound.id);
            else if (previous && leavesPresetWhenUnknown(this._settings))
                activatePreset(this._settings, NO_PRESET);
            // Last: a switch that failed is tried again on the next change.
            this._settings.set_string('monitor-set', name);
        } catch (error) {
            logError(error, 'widget-panel: switching the preset by monitors failed');
        }
    }

    destroy() {
        Main.layoutManager.disconnect(this._changedId);
        if (this._settleId) {
            GLib.Source.remove(this._settleId);
            this._settleId = 0;
        }
        this._settings = null;
    }
}
