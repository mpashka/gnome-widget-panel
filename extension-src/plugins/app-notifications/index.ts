// @ts-nocheck
// @tag:widget-app-notifications
//
// One button per application tray item, read by the widget's own
// StatusNotifierItem host (sniHost.ts). Design: README.md.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Gio from 'gi://Gio';
import St from 'gi://St';

import * as BoxPointer from 'resource:///org/gnome/shell/ui/boxpointer.js';
import * as Config from 'resource:///org/gnome/shell/misc/config.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {clearOnDestroy} from '../../actorRelease.js';
import {animateTooltipVisibility, positionTooltip} from '../../tooltip.js';
import {SniHost, isCancelled, isUnknownMethod} from './sniHost.js';
import {loadItemIcon} from './sniIcon.js';
import {isShownStatus, statusAreaRole, tooltipText} from './sniPixmap.js';

const shellVersion = parseFloat(Config.PACKAGE_VERSION);

// Asked of a pixmap list before the scale factor: the largest the panel draws
// a tray icon is 20px, and a little headroom keeps a downscale sharp.
const ICON_REQUEST_SIZE = 24;


function sameIcon(a, b) {
    const samePixmap = (x, y) => (x === null ? y === null : y !== null && x.equal(y));
    return a.status === b.status &&
        a.iconName === b.iconName &&
        a.iconThemePath === b.iconThemePath &&
        a.attentionIconName === b.attentionIconName &&
        samePixmap(a.iconPixmap, b.iconPixmap) &&
        samePixmap(a.attentionIconPixmap, b.attentionIconPixmap);
}



const SniItemButton = GObject.registerClass(
    class SniItemButton extends St.Button {
        _init(host, entry) {
            super._init({
                // `#extBtn` carries the tray spacing rule of the vertical strip.
                name: 'extBtn',
                style_class: 'button btn',
                reactive: true,
                track_hover: true,
                can_focus: true,
                button_mask: St.ButtonMask.ONE | St.ButtonMask.TWO | St.ButtonMask.THREE,
            });
            this._host = host;
            this._entry = entry;
            this._state = null;
            this._rotated = false;
            this._iconCancellable = null;
            this._menuLoan = null;
            this._scrollX = 0;
            this._scrollY = 0;

            this._icon = new St.Icon({style_class: 'system-status-icon'});
            this.set_child(this._icon);

            this._tooltip = new St.Label({style_class: 'dash-label', visible: false});
            Main.uiGroup.add_child(this._tooltip);
            clearOnDestroy(this._tooltip, () => (this._tooltip = null));

            this.connect('notify::hover', () => {
                if (!this._tooltip?.text)
                    return;
                if (this.hover)
                    positionTooltip(this);
                animateTooltipVisibility(this, this.hover);
            });
            this.connect('clicked', (_button, clickedButton) => this._onClicked(clickedButton));
            this.connect('scroll-event', (_actor, event) => this._onScroll(event));
            this.connect('destroy', () => this._release());
        }

        get entry() {
            return this._entry;
        }

        update(state) {
            const iconChanged = this._state === null || !sameIcon(this._state, state);
            this._state = state;
            this.visible = isShownStatus(state.status);
            this.accessible_name = state.title;
            if (this._tooltip)
                this._tooltip.text = tooltipText(state.title, state.toolTipTitle, state.toolTipBody);
            if (iconChanged)
                this._loadIcon();
        }

        setRotated(rotated) {
            this._rotated = rotated;
        }

        _loadIcon() {
            this._iconCancellable?.cancel();
            const cancellable = new Gio.Cancellable();
            this._iconCancellable = cancellable;
            const scale = St.ThemeContext.get_for_stage(global.stage).scale_factor;
            loadItemIcon(this._state, ICON_REQUEST_SIZE * scale, cancellable)
                .then(gicon => {
                    if (!cancellable.is_cancelled()) {
                        // Built here and not hoisted to a module constant: a GObject
                        // created while the module loads outlives disable(), which EGO
                        // rejects (Shexli EGO-L-001).
                        this._icon.gicon = gicon ?? new Gio.ThemedIcon({name: 'image-missing'});
                    }
                })
                .catch(e => {
                    if (!isCancelled(e))
                        console.warn(`app-notifications: cannot load the icon of ${this._entry}: ${e.message}`);
                });
        }

        _onClicked(clickedButton) {
            const [x, y] = this._center();
            const point = new GLib.Variant('(ii)', [x, y]);
            if (clickedButton === Clutter.BUTTON_PRIMARY)
                this._activate(x, y);
            else if (clickedButton === Clutter.BUTTON_MIDDLE)
                this._callItem('SecondaryActivate', point);
            else if (clickedButton === Clutter.BUTTON_SECONDARY && !this._toggleIndicatorMenu())
                this._callItem('ContextMenu', point);
        }

        // An ItemIsMenu item has nothing to activate: its menu is the action.
        async _activate(x, y) {
            if (this._state?.itemIsMenu && this._toggleIndicatorMenu())
                return;
            try {
                await this._host.activate(this._entry, x, y, global.get_current_time());
            } catch (e) {
                if (isUnknownMethod(e)) {
                    if (!this._toggleIndicatorMenu())
                        this._callItem('ContextMenu', new GLib.Variant('(ii)', [x, y]));
                } else if (!isCancelled(e)) {
                    console.warn(`app-notifications: ${this._entry} refused Activate: ${e.message}`);
                }
            }
        }

        _callItem(method, params) {
            this._host.call(this._entry, method, params).catch(e => {
                if (!isCancelled(e))
                    console.warn(`app-notifications: ${this._entry} refused ${method}: ${e.message}`);
            });
        }

        // Smooth deltas come in fractions on a touchpad; whole steps are sent
        // and the remainder is kept for the next event.
        _onScroll(event) {
            if (event.get_scroll_direction() !== Clutter.ScrollDirection.SMOOTH)
                return Clutter.EVENT_PROPAGATE;
            const [dx, dy] = event.get_scroll_delta();
            this._scrollX += dx;
            this._scrollY += dy;
            const stepX = Math.trunc(this._scrollX);
            const stepY = Math.trunc(this._scrollY);
            this._scrollX -= stepX;
            this._scrollY -= stepY;
            if (stepX !== 0)
                this._callItem('Scroll', new GLib.Variant('(is)', [stepX, 'horizontal']));
            if (stepY !== 0)
                this._callItem('Scroll', new GLib.Variant('(is)', [stepY, 'vertical']));
            return Clutter.EVENT_STOP;
        }

        _center() {
            const [x, y] = this.get_transformed_position();
            const [width, height] = this.get_transformed_size();
            return [Math.round(x + width / 2), Math.round(y + height / 2)];
        }

        // The menu ubuntu-appindicators built for this item (from its
        // com.canonical.dbusmenu) belongs to its top-bar indicator; it is lent
        // to this button while open and handed back on close. Returns false when
        // there is no such menu, so the caller falls back to ContextMenu.
        _toggleIndicatorMenu() {
            const menu = Main.panel.statusArea[statusAreaRole(this._entry)]?.menu;
            if (!menu || menu.isEmpty())
                return false;
            if (menu.isOpen) {
                menu.close(BoxPointer.PopupAnimation.FULL);
                return true;
            }
            this._borrowMenu(menu);
            menu.open(BoxPointer.PopupAnimation.FULL);
            return true;
        }

        _borrowMenu(menu) {
            this._returnMenu();
            const boxPointer = menu._boxPointer;
            const loan = {
                menu,
                sourceActor: menu.sourceActor,
                arrowSide: boxPointer._userArrowSide,
                signalIds: [],
            };
            menu.sourceActor = this;
            // The BoxPointer flips to the opposite side when there is no room.
            boxPointer._userArrowSide = this._rotated ? St.Side.LEFT : St.Side.TOP;
            loan.signalIds.push(
                menu.connect('open-state-changed', (_menu, open) => {
                    if (open)
                        this.add_style_pseudo_class('active');
                    else if (!boxPointer.visible)
                        this._returnMenu();
                }),
                // After the close animation: returning the arrow side earlier
                // makes the closing menu jump.
                menu.connect('menu-closed', () => this._returnMenu()),
                menu.connect('destroy', () => {
                    this._menuLoan = null;
                    this.remove_style_pseudo_class('active');
                })
            );
            this._menuLoan = loan;
        }

        _returnMenu() {
            const loan = this._menuLoan;
            if (!loan)
                return;
            this._menuLoan = null;
            for (const id of loan.signalIds)
                loan.menu.disconnect(id);
            loan.menu.sourceActor = loan.sourceActor;
            loan.menu._boxPointer._userArrowSide = loan.arrowSide;
            this.remove_style_pseudo_class('active');
        }

        _release() {
            this._iconCancellable?.cancel();
            this._iconCancellable = null;
            if (this._menuLoan?.menu.isOpen)
                this._menuLoan.menu.close(BoxPointer.PopupAnimation.NONE);
            this._returnMenu();
            this._tooltip?.destroy();
            this._tooltip = null;
        }
    }
);



const AppNotifications = GObject.registerClass(
    class AppNotifications extends St.BoxLayout {
        _init() {
            super._init({name: 'AppNotifications'});
            this._buttons = new Map();
            this._rotated = false;
            this._host = new SniHost(Gio.DBus.session, {
                onItemChanged: state => this._showItem(state),
                onItemRemoved: entry => this._removeItem(entry),
            });
            this.connect('destroy', () => this._release());
        }

        setPanelLayout({vertical}) {
            this._rotated = vertical;
            if (shellVersion > 47)
                this.orientation = vertical ? Clutter.Orientation.VERTICAL : Clutter.Orientation.HORIZONTAL;
            else
                this.vertical = vertical;
            for (const button of this._buttons.values())
                button.setRotated(vertical);
        }

        _showItem(state) {
            let button = this._buttons.get(state.entry);
            if (!button) {
                button = new SniItemButton(this._host, state.entry);
                button.setRotated(this._rotated);
                this._buttons.set(state.entry, button);
                this.add_child(button);
            }
            button.update(state);
        }

        _removeItem(entry) {
            this._buttons.get(entry)?.destroy();
            this._buttons.delete(entry);
        }

        _release() {
            this._host?.destroy();
            this._host = null;
            this._buttons.clear();
        }
    }
);


export function create(_parent, _options) {
    return new AppNotifications();
}
