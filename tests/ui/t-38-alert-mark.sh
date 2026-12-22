#!/usr/bin/env bash
# @tag:ui-testing @tag:alerts
# The panel's alert mark in a running shell. Everything about *what* it says is
# unit-tested (tests/alerts.test.mjs); what only a shell can answer is that the
# mark is there at all without being configured, that it takes no space while
# there is nothing to say, and that no edit of the widget list can remove it.
#
# The alerts are published straight into the registry instead of being provoked
# through a real fault: the one producer today writes into the user's own
# ~/.claude, which this harness does not isolate, and a test may not touch it.
source "$(dirname -- "${BASH_SOURCE[0]}")/lib.sh"

# Deliberately one unrelated widget: the mark is not in this list and must not
# need to be.
ui_start '{"schema":1,"plugins":[{"id":"clock","enabled":true}]}'

A='panel._alertBtn'
WARNING='{id:"t-38",severity:"warning",title:"Something is off",detail:["Found: nothing good"]}'

ui_wait_js "$A != null" 15 || fail "the panel built no alert mark"
_ui_log 'ok - the mark exists without being in the widget list'

# --- nothing to say, nothing on screen ------------------------------------
assert_eq "$(ui_eval "$A.visible")" "false" \
    'with no alert standing the mark takes no panel space'
assert_true 'panel.mapped' 'the panel is alive with the mark hidden'

# --- an alert puts it on screen -------------------------------------------
ui_eval "$A._alerts.apply($WARNING)" >/dev/null
ui_wait_js "$A.visible === true" 10 || fail "an alert did not bring the mark on screen"
assert_true "$A._stateClass === 'panel-alert-warning'" \
    'a warning is drawn as a warning'
assert_true "$A.child.icon_name === 'dialog-warning-symbolic'" \
    'the warning icon is the triangle'
tooltip="$(ui_eval "$A._tooltip.text")"
assert_contains "$tooltip" 'Something is off' 'hovering would say what is wrong'
assert_contains "$tooltip" 'Found: nothing good' 'and the facts under it'
_ui_log 'ok - an alert reaches the panel'

# --- severity is visible, not just recorded -------------------------------
ui_eval "$A._alerts.apply({id:'t-38-error',severity:'error',title:'Nothing works'})" >/dev/null
ui_wait_js "$A._stateClass === 'panel-alert-error'" 10 \
    || fail "an error did not outrank the warning on the mark"
assert_true "$A.child.icon_name === 'dialog-error-symbolic'" \
    'an error gets the louder icon'
ui_eval "$A._alerts.clear('t-38-error')" >/dev/null
ui_wait_js "$A._stateClass === 'panel-alert-warning'" 10 \
    || fail "clearing the error did not fall back to the warning that still stands"
_ui_log 'ok - the loudest alert decides the mark'

# --- no widget edit can take it away --------------------------------------
ui_eval 'globalThis.t38MarkBeforeReload = panel._alertBtn' >/dev/null
ui_config_write '{"schema":1,"plugins":[{"id":"clock","enabled":true},{"id":"caffeine","enabled":true}]}'
ui_wait_js "plugin('caffeine') !== null" 15 || fail "the widget list did not reload"
assert_true 'globalThis.t38MarkBeforeReload === panel._alertBtn' \
    'a live reload does not rebuild the mark'
assert_true "$A.visible === true" \
    'the standing alert survives a widget reload'
assert_true 'panel.get_children().indexOf(panel._alertBtn) === panel.get_children().length - 1' \
    'the mark stays the last child, whatever the widget list does'
_ui_log 'ok - the mark is not configuration'

# --- and it goes when the cause does --------------------------------------
ui_eval "$A._alerts.clear('t-38')" >/dev/null
ui_wait_js "$A.visible === false" 10 \
    || fail "the mark stayed on screen after its last alert was cleared"
_ui_log 'ok - a warning is on screen only while it stands'

exit 0
