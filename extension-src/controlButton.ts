// @ts-nocheck
// @tag:ui
/*
 * Floating-Mini-Panel for GNOME Shell 46+
 *
 * Copyright 2024, 2025 Gerhard Himmel
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

'use strict';

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Meta from 'gi://Meta';
import St from 'gi://St';

import * as Config from 'resource:///org/gnome/shell/misc/config.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {clickModifiers} from './clickModifiers.js';
import {
    NO_PRESET,
    activatePreset,
    loadPresetStore,
} from './presetStore.js';
import * as SystemInfo from './systemInfo.js';

const DISPLAY = global.display;

const shellVersion = parseFloat(Config.PACKAGE_VERSION);

// GNOME 50's Mutter no longer exposes the `Meta.Cursor` enum that older Shell
// releases used, so `Meta.Cursor.MOVE` / `.DEFAULT` throw "Meta.Cursor is
// undefined". Guard the cursor change: when the enum is present we still show
// the move/default cursor while dragging; otherwise the drag just keeps the
// default cursor. Without this the thrown error aborted the drag cleanup and
// the post-drag `_relocate` mid-way.
function setDragCursor(name) {
    try {
        const value = Meta.Cursor?.[name];
        if (value !== undefined)
            DISPLAY.set_cursor(value);
    } catch (_e) {}
}

const Alignment = {
    NONE: 0,
    TOP: 1,
    BOTTOM: 2,
    LEFT: 4,
    RIGHT: 8,
    CENTER: 16,
};

// Press-and-hold threshold (ms) that distinguishes a click from a long-press.
// The middle button's orientation toggle is the only long-press action left:
// the right button's "hide the panel for 5s" was removed in favour of the
// explicit Collapse/Expand menu item, because a hidden panel with no visible
// trigger and no setting is not a feature a user can find or undo. Must
// comfortably exceed how long an ordinary deliberate click can hold the button
// down — 250ms was too tight: a normal (if slightly slow, e.g. touchpad
// secondary-click) right-click routinely takes longer than that, so it was
// misread as a long-press and hid the panel instead of opening the context menu
// (issue #3). Left-button dragging does NOT wait for this threshold: it starts
// on the first pointer movement (see the MOTION handler), so raising it never
// makes the widget feel "glued".
const LONGPRESS_MS = 400;

const CtlActions = GObject.registerClass(
    class CtlActions extends Clutter.Action {
        constructor(actor) {
            super();
            this._actor = actor;
            this._parent = this._actor._parent;
            this._click = false;
            this._longpress = false;
            this._menuOpenAtPress = false;
            this._grab = null;
        }

        vfunc_handle_event(event) {
            switch (event.type()) {
                case Clutter.EventType.MOTION:
                    // Start the drag on the FIRST movement while the primary
                    // button is held, instead of waiting for the long-press
                    // timer to enter drag mode. Gating drag-start on the timer
                    // made the widget feel "glued" — it would not move until
                    // LONGPRESS_MS elapsed — which got noticeably worse once #3
                    // raised that threshold to 400ms to fix right-click. Now the
                    // threshold only governs the middle/right long-press actions;
                    // dragging is immediate. `_leftBtnLongPress()` guards on a
                    // null grab, so the still-pending timer is a harmless no-op.
                    if (
                        this._grab === null &&
                        !this._longpress &&
                        event.get_state() & Clutter.ModifierType.BUTTON1_MASK
                    ) {
                        this._longpress = true;
                        if (this._timeoutId) {
                            GLib.Source.remove(this._timeoutId);
                            this._timeoutId = null;
                        }
                        this._leftBtnLongPress();
                    }
                    // Execute Drag
                    if (this._grab !== null) {
                        let [x, y] = event.get_coords();
                        x = Math.ceil(x - this._actor.width / 2);
                        y = Math.ceil(y - this._actor.height / 2);
                        this._parent.set_position(x, y);
                    }
                    break;
                case Clutter.EventType.BUTTON_PRESS:
                    // Reset the per-sequence gesture flags here in addition to
                    // vfunc_register_sequence: the panel menu-manager's modal
                    // grab can consume a sequence's register callback, leaving
                    // stale _click/_longpress from the previous cycle and
                    // breaking the next click. Also snapshot the menu's open
                    // state *now*, before the grab's ClickGesture can toggle it
                    // on the matching release, so right-click can toggle the
                    // menu deterministically (see _rightBtnClick).
                    this._click = false;
                    this._longpress = false;
                    this._menuOpenAtPress = this._actor.menu.isOpen;
                    // Test longpress
                    if (this._timeoutId) {
                        GLib.Source.remove(this._timeoutId);
                        this._timeoutId = null;
                    }
                    this._timeoutId = GLib.timeout_add(
                        GLib.PRIORITY_DEFAULT,
                        LONGPRESS_MS,
                        () => {
                            if (!this._click) {
                                this._longpress = true;
                                // Ignoring modifier keys (event.get_state())
                                switch (event.get_button()) {
                                    case Clutter.BUTTON_PRIMARY:
                                        this._leftBtnLongPress();
                                        break;
                                    case Clutter.BUTTON_MIDDLE:
                                        this._middleBtnLongPress();
                                        break;
                                    default:
                                        break;
                                }
                            }
                            this._timeoutId = null;
                            return GLib.SOURCE_REMOVE;
                        }
                    );
                    break;
                case Clutter.EventType.BUTTON_RELEASE:
                    // Button released after longpress
                    if (this._longpress) {
                        // End Drag and clean up
                        if (this._grab !== null) {
                            Main.popModal(this._grab);
                            this._grab.dismiss();
                            this._grab = null;
                            this._actor.firstChild.opacity = 255;
                            setDragCursor('DEFAULT');
                            this._parent._relocate(true);
                        }
                    } else {
                        // Button released after click (quick release). Keep only
                        // Shift/Ctrl: a real release carries lock modifiers
                        // (NumLock=0x10, CapsLock) and button masks, which made
                        // every `case` miss so the click did nothing (issue #3).
                        this._click = true;
                        let state = clickModifiers(event.get_state());
                        switch (event.get_button()) {
                            case Clutter.BUTTON_PRIMARY:
                                this._leftBtnClick(state);
                                break;
                            case Clutter.BUTTON_MIDDLE:
                                this._middleBtnClick(state);
                                break;
                            case Clutter.BUTTON_SECONDARY:
                                this._rightBtnClick(state);
                                break;
                            default:
                                break;
                        }
                    }
                    break;
                default:
                    break;
            }
        }

        // Left longpress action
        _leftBtnLongPress() {
            // Prepare Drag if no other drag is ongoing
            if (this._grab === null) {
                this._grab = Main.pushModal(this._actor);
                this._actor.remove_style_pseudo_class('focus');
                this._parent.style = null;
                this._actor.firstChild.opacity = 0;
                setDragCursor(shellVersion < 47 ? 'MOVE_OR_RESIZE_WINDOW' : 'MOVE');
            }
        }

        // Middle longpress action
        _middleBtnLongPress() {
            // ORIENTATION
            this._actor._changeOrientation();
        }

        // Left click — intentionally a no-op. A plain left click on the drag
        // handle must not open the overview / app grid (the handle is only for
        // dragging and the right-click menu; a dedicated gnome-menu widget is the
        // entry point instead). The former Shift/Ctrl+left-click alignment
        // shortcuts were removed — alignment lives in the preferences window.
        _leftBtnClick(_state) {}

        // Middle click
        _middleBtnClick(state) {
            // Only a plain middle-click acts (toggle the indicators drawer).
            // Shift/Ctrl+middle-click alignment shortcuts were removed with the
            // right-click ones — alignment lives in the preferences window.
            // While collapsed the drawer is hidden with every other widget, so
            // toggling it would silently change state the user cannot see.
            // app-notifications is no longer a drawer (gwp-627): no toggle.
            if (state === 0 && !this._parent.isCollapsed())
                this._parent._indsDrawer?.toggle?.();
        }

        // Right click
        _rightBtnClick(state) {
            switch (state) {
                case 0:
                    // Toggle deterministically from the press-time snapshot.
                    // Reading menu.isOpen (or calling menu.toggle()) here would
                    // race with the panel menu-manager's ClickGesture, which
                    // closes an open menu on this same release. That race made
                    // right-click open the menu only every other time. Deciding
                    // from the state captured on press removes the race.
                    if (this._menuOpenAtPress) {
                        this._actor.menu.close();
                    } else {
                        this._actor.menu.open();
                    }
                    break;
                default:
                    // Shift/Ctrl+right-click no longer aligns the panel to a
                    // corner — panel alignment lives in the preferences window.
                    // (Those orphaned shortcuts also fired unexpectedly once #3
                    // stopped masking NumLock out of the click state.)
                    break;
            }
        }

        // Register new button press and release with 'return true'
        vfunc_register_sequence(event) {
            // Reset detected Click and Longpress properties here before a new
            // Press-Release-Cycle starts, because they are needed during
            // the complete cycle.
            if (event.type() === Clutter.EventType.BUTTON_PRESS) {
                this._click = false;
                this._longpress = false;
            }
            return true;
        }

        vfunc_sequence_cancelled() {}

        destroy() {
            if (this._timeoutId) {
                GLib.Source.remove(this._timeoutId);
                this._timeoutId = null;
            }
            // A teardown while the handle is held — a screen lock mid-drag, a
            // live widget reload — would otherwise leave the modal grab taken,
            // the handle invisible and the pointer stuck on the move cursor.
            if (this._grab !== null) {
                Main.popModal(this._grab);
                this._grab.dismiss();
                this._grab = null;
                setDragCursor('DEFAULT');
            }
            // NB: this is a Clutter.Action, not an actor — it has no
            // `super.destroy()`. Calling it threw "super.destroy is not a
            // function", which aborted ControlButton.destroy() → the whole
            // FloatingMiniPanel.destroy()/disable(). On screen lock that left the
            // extension in ERROR so GNOME never re-enabled it on unlock and the
            // widget vanished (issue #7). The action is released when its actor
            // is destroyed; here we only need to drop the pending timeout.
        }
    }
);

const MenuItem = GObject.registerClass(
    class MenuItem extends PopupMenu.PopupBaseMenuItem {
        constructor(name, hotkey, action, params) {
            super(params);

            this.side = new St.Label({
                text: name,
                x_expand: true,
                x_align: Clutter.ActorAlign.START,
            });
            this.add_child(this.side);
            // Kept as a field so a caller can fill it in later (the version
            // string is now read asynchronously — see ControlButton below).
            this.hotkeyLabel = new St.Label({
                text: hotkey,
                x_expand: true,
                x_align: Clutter.ActorAlign.END,
                style: 'color: grey !important;',
            });
            this.add_child(this.hotkeyLabel);
            this.connect('activate', () => action());
        }
    }
);

export const ControlButton = GObject.registerClass(
    class ControlButton extends St.BoxLayout {
        constructor(parent) {
            super({
                name: 'ctlBtn',
                reactive: true,
                track_hover: true,
                style_class: 'button ctlBtn',
            });

            this._parent = parent;
            // Guards async continuations (version string, URL builds) that may
            // resolve after this button has been destroyed.
            this._destroyed = false;

            this.add_child(
                new St.Icon({
                    icon_name: 'list-drag-handle-symbolic',
                    style_class: 'system-status-icon',
                    x_expand: true,
                    x_align: Clutter.ActorAlign.CENTER,
                })
            );

            // Control Menu
            this.menu = new PopupMenu.PopupMenu(this, 0.5, St.Side.TOP);
            Main.uiGroup.add_child(this.menu.actor);
            Main.panel.menuManager.addMenu(this.menu);
            this.menu.actor.hide();

            // Non-reactive header showing the extension name and the identity of
            // the build that is running: version + release channel, and under it
            // the commit that build came from, with `-dirty` when that tree had
            // uncommitted changes. The version alone is the same string for every
            // build between two releases, which is no use when the question is
            // "is what I am looking at the change I just made".
            //
            // Stacked rather than joined into one line on purpose: side by side
            // they would make this row half again as wide as the widest menu
            // item, and a menu is not allowed to answer that by ellipsizing text
            // nothing can then reveal (UX: truncate only what stays reachable).
            // Two short lines cost height
            // the row has to spare and no width at all.
            //
            // Read via the process-safe systemInfo helper; both reads are async
            // (metadata.json and build-stamp.json), so start with an empty hotkey
            // column and fill it in when they resolve, guarding against the
            // button having been destroyed meanwhile.
            const headerItem = new MenuItem(
                'GNOME Widget Panel',
                '',
                () => {},
                {reactive: false, can_focus: false}
            );
            headerItem.hotkeyLabel.set_style(
                'color: grey !important; text-align: right;'
            );
            this.menu.addMenuItem(headerItem);
            Promise.all([SystemInfo.versionDisplay(), SystemInfo.buildIdDisplay()])
                .then(([version, buildId]) => {
                    if (this._destroyed || !headerItem.hotkeyLabel)
                        return;
                    headerItem.hotkeyLabel.set_text(
                        buildId ? `${version}\n${buildId}` : version
                    );
                })
                .catch(() => {});
            this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

            this._presetSection = new PopupMenu.PopupMenuSection();
            this.menu.addMenuItem(this._presetSection);

            // Collapse / Expand. Collapsing hides every widget and leaves only
            // this drag handle on screen — its context menu is what brings the
            // panel back, so the action is always reversible from what stays
            // visible. This is the explicit replacement for the removed
            // right-button long-press that hid the whole panel for five seconds.
            this._collapseItem = new MenuItem('Collapse', '', () => {
                this._parent.setCollapsed(!this._parent.isCollapsed());
            });
            this.menu.addMenuItem(this._collapseItem);
            this._syncCollapseLabel();

            this.menu.addMenuItem(
                new MenuItem('Settings…', '', () => {
                    this._parent.openPreferences();
                })
            );

            // "Release notes" opens this version's GitHub Release page (the
            // per-version release-notes page, version in its URL). controlButton
            // runs in the Shell process; systemInfo is process-safe, so call it
            // directly, like "Report a bug" below.
            this.menu.addMenuItem(
                new MenuItem('Release notes', '', () => {
                    SystemInfo.releaseNotesUrl()
                        .then(url => SystemInfo.openUrl(url))
                        .catch(() => {});
                })
            );

            // Opens the extensions.gnome.org store page for this extension.
            this.menu.addMenuItem(
                new MenuItem('View on extensions.gnome.org', '', () => {
                    SystemInfo.openUrl(SystemInfo.egoUrl);
                })
            );

            // Opens a prefilled GitHub bug-report issue form in the browser.
            // controlButton runs in the Shell process; systemInfo is process-safe
            // (guards its Shell-only reads), so call it directly to keep the panel
            // and menu decoupled.
            this.menu.addMenuItem(
                new MenuItem('Report a bug', '', () => {
                    SystemInfo.bugReportUrl()
                        .then(url => SystemInfo.openUrl(url))
                        .catch(() => {});
                })
            );

            // Opens the GitHub feature-request form. featureRequestUrl builds no
            // system info (no file I/O), so it is synchronous — open directly.
            // Mirrors the About group's "Suggest a feature" row (same label/URL).
            this.menu.addMenuItem(
                new MenuItem('Suggest a feature', '', () => {
                    SystemInfo.openUrl(SystemInfo.featureRequestUrl());
                })
            );

            this.menu.connect('open-state-changed', () => {
                // Label the item with the action it performs, read from the
                // panel each time the menu opens so an external change to the
                // `collapsed` key (gsettings, another session) is reflected.
                this._syncCollapseLabel();
                if (this.menu.isOpen)
                    this._rebuildPresetSection();
                if (this.has_style_pseudo_class('active')) {
                    this.remove_style_pseudo_class('active');
                } else {
                    this.add_style_pseudo_class('active');
                }
                return GLib.SOURCE_PROPAGATE;
            });

            // Keep this control button's orientation in sync with the panel so
            // the gestures in CtlActions can read `this[this.orientStr]`, and
            // point the (Settings) menu arrow at the correct side. The former
            // per-item label rewriting was dropped together with the alignment
            // menu items; panel alignment now lives in the preferences window.
            this.orientStr = shellVersion > 47 ? 'orientation' : 'vertical';
            this._parent.bind_property_full(
                this.orientStr,
                this,
                this.orientStr,
                GObject.BindingFlags.SYNC_CREATE,
                (binding, value) => {
                    this.menu._boxPointer._userArrowSide = value
                        ? St.Side.LEFT
                        : St.Side.TOP;
                    return [binding, value];
                },
                null
            );

            // Handling for GNOME 46, 47, 48, 49
            // Keep a reference so destroy() can release CtlActions' own
            // long-press GLib timer; add_action() does not hand back (or
            // itself release) the action instance.
            this._ctlActions = new CtlActions(this);
            this.add_action(this._ctlActions);

            this.connect('scroll-event', (obj, event) => {
                Main.wm.handleWorkspaceScroll(event);
            });
        }

        // "Collapse" while the panel is expanded, "Expand" once it is collapsed.
        _syncCollapseLabel() {
            if (!this._collapseItem?.side)
                return;
            this._collapseItem.side.set_text(
                this._parent.isCollapsed() ? 'Expand' : 'Collapse'
            );
        }

        // Read on every open, so a preset created or renamed in preferences
        // shows up without a reload. Empty while there are no presets: then
        // "No preset" would be the only, already chosen, entry.
        _rebuildPresetSection() {
            this._presetSection.removeAll();
            const store = loadPresetStore(this._parent._sets);
            if (store.presets.length === 0)
                return;
            const entries = [
                {id: NO_PRESET, name: 'No preset'},
                ...store.presets,
            ];
            for (const {id, name} of entries) {
                const item = new MenuItem(name, '', () => {
                    activatePreset(this._parent._sets, id);
                });
                item.setOrnament(
                    id === store.active
                        ? PopupMenu.Ornament.DOT
                        : PopupMenu.Ornament.NO_DOT
                );
                this._presetSection.addMenuItem(item);
            }
            this._presetSection.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        }



        _doAlign(align) {
            this._parent._sets.set_int('aligned', align);
            this._parent._relocate(false);
        }

        // Toggle horizontal <-> vertical by writing the single `orientation`
        // enum; the panel's `changed::orientation` handler applies the layout,
        // rotates the graph widgets and relocates. (Going vertical uses the
        // `right` rotation; pick `left`/`right` explicitly in preferences.)
        _changeOrientation() {
            this._doAlign(Alignment.NONE);
            const goVertical = this._parent.width > this._parent.height;
            this._parent._sets.set_string(
                'orientation',
                goVertical ? 'right' : 'horizontal'
            );
        }

        destroy() {
            this._destroyed = true;
            if (this._ctlActions) {
                this._ctlActions.destroy();
                this._ctlActions = null;
            }
            // Destroying the source actor does not destroy its PopupMenu: the
            // boxpointer stays in Main.uiGroup, the entry stays in
            // Main.panel.menuManager and PopupMenuBase keeps its sessionMode
            // handler. The panel is rebuilt on every unlock, so one unreleased
            // menu per lock would accumulate for the whole session.
            if (this.menu) {
                this.menu.destroy();
                this.menu = null;
            }
            super.destroy();
        }
    }
);
