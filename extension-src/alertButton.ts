// @ts-nocheck
// @tag:alerts
//
// The panel's own alert mark: a triangle that appears when the extension has
// something to tell its user about itself, and hovering it says what. The
// alerts themselves and the verdict are alerts.ts; this is only the actor.
//
// It is not a widget in the `widgets` key and therefore not something a user can
// remove — like the control button, it is built by the panel itself. A problem
// nobody configured a reporter for would be a problem nobody hears about, and
// the whole point of an alert is that it reaches someone who did not ask.

import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {animateTooltipVisibility, positionTooltip} from './tooltip.js';


const AlertButton = GObject.registerClass(
    class AlertButton extends St.Button {
        _init(parent, alerts) {
            this._parent = parent;
            this._alerts = alerts;
            this._stateClass = null;
            // Starting hidden: the common case is nothing to report, and a
            // button that flashed on every login before vanishing would train
            // the user to ignore it.
            this.selfHidden = true;

            super._init({
                style_class: 'button ctlBtn',
                reactive: true,
                track_hover: true,
                can_focus: true,
                child: new St.Icon({
                    icon_name: 'dialog-warning-symbolic',
                    style_class: 'system-status-icon',
                }),
            });

            this._tooltip = new St.Label({
                style_class: 'dash-label',
                visible: false,
            });
            Main.uiGroup.add_child(this._tooltip);

            this.connect('notify::hover', () => this._onHoverChanged());
            // The panel destroys its children with super.destroy(), and a
            // disposal that starts in C never reaches a JS override — so the
            // subscription and the tooltip are released from the signal
            // (object-model.md). Leaking the subscription would be the worse
            // half: the registry outlives the panel, and it would call back into
            // a destroyed actor on the next alert.
            this.connect('destroy', () => this._onDestroy());

            this._unwatch = alerts.watch(() => this._apply());
            this._apply();
        }

        _apply() {
            try {
                const summary = this._alerts.summary();
                this.child.icon_name = summary.icon;
                if (this._stateClass)
                    this.remove_style_class_name(this._stateClass);
                this._stateClass = `panel-alert-${summary.kind}`;
                this.add_style_class_name(this._stateClass);
                this._tooltip.text = summary.tooltip;
                if (this._tooltip.visible)
                    positionTooltip(this);
                this._applyVisibility(summary.visible);
            } catch (error) {
                logError(error, 'widget-panel: failed to update the alert mark');
            }
        }

        // The panel owns `visible` (collapsing hides every widget regardless),
        // so the choice is recorded on the actor and the panel is asked to
        // re-resolve it — see contracts.ts, `PluginActor.selfHidden`.
        _applyVisibility(visible) {
            const selfHidden = !visible;
            if (this.selfHidden === selfHidden)
                return;
            this.selfHidden = selfHidden;
            if (this.get_parent())
                this._parent?.updateWidgetVisibility?.();
        }

        _onHoverChanged() {
            if (this.hover) {
                positionTooltip(this);
                animateTooltipVisibility(this, true);
                return;
            }
            animateTooltipVisibility(this, false);
        }

        _onDestroy() {
            if (this._unwatch) {
                this._unwatch();
                this._unwatch = null;
            }
            if (this._tooltip) {
                this._tooltip.destroy();
                this._tooltip = null;
            }
        }
    }
);


export function createAlertButton(parent, alerts) {
    return new AlertButton(parent, alerts);
}
