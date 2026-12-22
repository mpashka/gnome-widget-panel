// @ts-nocheck
// @tag:widget-unknown-monitors @tag:presets
//
// A question mark while no preset is chosen for the connected monitors; a click
// opens the preferences where one is chosen. Off screen the rest of the time.

import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {loadPresetStore} from '../../presetStore.js';
import {presetForMonitors} from '../../presets.js';
import {animateTooltipVisibility, positionTooltip} from '../../tooltip.js';
import {buildButtonContent} from '../panelButtonContent.js';

const DEFAULTS = {
    icon: 'dialog-question-symbolic',
    text: '',
};


const UnknownMonitorsButton = GObject.registerClass(
    class UnknownMonitorsButton extends St.Button {
        constructor(parent, options) {
            super({
                style_class: 'button ctlBtn',
                reactive: true,
                track_hover: true,
                can_focus: true,
                child: buildButtonContent({}, DEFAULTS),
            });

            this._parent = parent;
            this._settings = parent._sets;
            this._asks = options.onUnknown !== 'no-preset';

            this._tooltip = new St.Label({
                style_class: 'dash-label',
                visible: false,
            });
            Main.uiGroup.add_child(this._tooltip);

            this.connect('clicked', () => this._parent.openPreferences());
            this.connect('notify::hover', () => {
                if (this.hover)
                    positionTooltip(this);
                animateTooltipVisibility(this, this.hover);
            });

            this._settingsIds = ['presets', 'monitor-set'].map(key =>
                this._settings.connect(`changed::${key}`, () => this._sync())
            );
            this._sync();
        }

        // With no presets there is nothing to choose from, so nothing to ask.
        _sync() {
            const monitors = this._settings.get_string('monitor-set');
            const store = loadPresetStore(this._settings);
            const unknown =
                monitors !== '' &&
                store.presets.length > 0 &&
                !presetForMonitors(store, monitors);
            this._tooltip.text =
                `No preset for these monitors: ${monitors}\nClick to choose one.`;

            const selfHidden = !(this._asks && unknown);
            if (this.selfHidden === selfHidden)
                return;
            this.selfHidden = selfHidden;
            if (selfHidden)
                this._tooltip.hide();
            // Before the panel has adopted this actor it applies visibility
            // itself, once all widgets are built.
            if (this.get_parent())
                this._parent.updateWidgetVisibility();
        }

        destroy() {
            for (const id of this._settingsIds)
                this._settings.disconnect(id);
            this._settingsIds = [];
            this._tooltip.destroy();
            this._tooltip = null;
            super.destroy();
        }
    }
);


export function create(parent, options) {
    return new UnknownMonitorsButton(parent, options);
}
