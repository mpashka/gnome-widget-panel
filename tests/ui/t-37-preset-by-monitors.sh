#!/usr/bin/env bash
# @tag:ui-testing @tag:presets @tag:widget-unknown-monitors
# The preset follows the monitor set: a set with a chosen preset switches it on,
# an unknown one keeps the preset and shows the question mark, the same set
# again leaves a manual choice alone.
# The headless session cannot plug monitors, so the watcher's reading of them is
# replaced.
source "$(dirname -- "${BASH_SOURCE[0]}")/lib.sh"
ui_start '{"schema":1,"plugins":[{"id":"clock","enabled":true},{"id":"unknown-monitors","enabled":true}]}'

WATCHER="panel._extension._monitorWatcher"
MARK="plugin('unknown-monitors')"
active() { ui_get presets | grep -o '"active":"[^"]*"'; }
connect_monitors() {
    ui_eval "$WATCHER._readModels = () => $1; Main.layoutManager.emit('monitors-changed'); true" >/dev/null
    ui_wait_js "$WATCHER._settleId === 0" || fail "the monitor change was not handled"
}

[[ "$(ui_get monitor-set)" != "''" ]] || fail "the real monitor set was not read"
assert_true "!$MARK.visible" "no question mark while there are no presets"

ui_set presets "$(python3 -c '
import json
def preset(id, name, monitors, aligned):
    widgets = json.dumps({"schema": 1, "plugins": [{"id": "clock", "enabled": True},
                                                   {"id": "unknown-monitors", "enabled": True}]})
    return {"id": id, "name": name, "monitors": monitors,
            "snapshot": {"widgets": widgets, "aligned": aligned, "orientation": "horizontal",
                         "content-padding": 0, "main-panel": "visible"}}
raw = json.dumps({"schema": 1, "active": "", "noPreset": None, "presets": [
    preset("p1", "Mobile", ["built-in"], 5), preset("p2", "Office", ["built-in + LEN X"], 9)]})
print(chr(39) + raw.replace(chr(92), chr(92) * 2) + chr(39))
')"
ui_wait_js "$MARK.visible" || fail "no question mark for monitors without a preset"

connect_monitors "['LEN X', 'built-in']"
assert_eq "$(active)" '"active":"p2"' "the office monitors switch Office on"
assert_eq "$(ui_get aligned)" "9" "Office brings its snap position"
ui_wait_js "!$MARK.visible" || fail "the question mark stayed for known monitors"

connect_monitors "['built-in']"
assert_eq "$(active)" '"active":"p1"' "undocking switches Mobile on"

connect_monitors "['built-in', 'PROJECTOR']"
assert_eq "$(active)" '"active":"p1"' "unknown monitors keep the preset"
ui_wait_js "$MARK.visible" || fail "no question mark for the projector"

connect_monitors "['LEN X', 'built-in']"
ui_eval "($WATCHER)._settings.set_string('presets', ($WATCHER)._settings.get_string('presets').replace('\"active\":\"p2\"', '\"active\":\"p1\"')); true" >/dev/null
connect_monitors "['built-in', 'LEN X']"
assert_eq "$(active)" '"active":"p1"' "the same monitors again keep a manual choice"

ui_config_write '{"schema":1,"plugins":[{"id":"clock","enabled":true},{"id":"unknown-monitors","enabled":true,"options":{"onUnknown":"no-preset"}}]}'
connect_monitors "['PROJECTOR']"
assert_eq "$(active)" '"active":""' "the widget's option switches to No preset instead"
