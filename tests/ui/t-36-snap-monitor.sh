#!/usr/bin/env bash
# @tag:ui-testing @tag:presets
# A snapped panel keeps to the monitor the user put it on, and only the user
# changes which one that is: with that monitor away the panel snaps where it is
# and the stored monitor stays.
source "$(dirname -- "${BASH_SOURCE[0]}")/lib.sh"
export GWP_UI_SECOND_MONITOR=800x600
ui_start

# Both virtual monitors are of one model; name them by connector instead.
ui_eval "Meta.Monitor.prototype.get_product = function () { return this.get_connector(); }; true" >/dev/null
SECOND_X="$(ui_eval "Main.layoutManager.monitors.find(m => m.width === 800).x")"
FIRST_X="$(ui_eval "Main.layoutManager.monitors.find(m => m.width === 1280).x")"
SECOND="$(ui_eval "(() => {
    const i = Main.layoutManager.monitors.findIndex(m => m.width === 800);
    const l = global.backend.get_monitor_manager().get_logical_monitors().find(m => m.get_number() === i);
    return l.get_monitors()[0].get_connector(); })()" | tr -d '"')"

ui_set aligned 5
ui_wait_js "panel._sets.get_string('snap-monitor') !== ''" || fail "the first snap did not record its monitor"
assert_true "panel.x === $FIRST_X" "snaps on the monitor the panel is on"

ui_set snap-monitor "''"
ui_eval "panel._relocate(false); true" >/dev/null
assert_eq "$(ui_get snap-monitor)" "''" "a forced move does not record a monitor"

ui_set snap-monitor "MetaVendor $SECOND"
ui_wait_js "panel.x === $SECOND_X" || fail "the panel did not go to its monitor"
_ui_log "ok - the panel snaps on the recorded monitor"

ui_set snap-monitor "LEN AWAY"
ui_eval "panel._relocate(false); true" >/dev/null
assert_true "panel.x === $SECOND_X" "with its monitor away the panel stays where it is"
assert_eq "$(ui_get snap-monitor)" "'LEN AWAY'" "and the recorded monitor is kept"

ui_eval "panel.set_position($FIRST_X + 200, 200); panel._relocate(true); true" >/dev/null
[[ "$(ui_get snap-monitor)" == "'MetaVendor "* ]] || fail "a drag did not record the monitor"
_ui_log "ok - a drag records the monitor"
