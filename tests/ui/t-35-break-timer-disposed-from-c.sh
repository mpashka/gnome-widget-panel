#!/usr/bin/env bash
# @tag:ui-testing @tag:widget-break-timer
# The one-second tick must not outlive the actor. The host calls destroy(), but
# the Shell also disposes actors from C — at session exit, or along with a
# parent — and a JS destroy() override is never reached that way. At the logout
# of 2026-12-22 12:42:51 the tick kept running and filled the journal with
# "Object Gjs_break-timer_breakTimerGraph_BreakTimerGraph … has been already
# disposed" from _tick → this.hover → _paintSignature → queue_repaint (gwp-344).
source "$(dirname -- "${BASH_SOURCE[0]}")/lib.sh"

ui_start '{"schema":1,"plugins":[{"id":"break-timer","enabled":true,
  "options":{"timers":[
    {"name":"micro","enabled":true,"workMinutes":10},
    {"name":"rest","enabled":true,"workMinutes":60},
    {"name":"daily","enabled":true}]}}]}'

ui_wait_js "plugin('break-timer') !== null" || fail "break-timer did not appear"
assert_true "plugin('break-timer')._timeoutId !== null" "the tick runs to begin with"

# Dispose the actor the way Clutter does when a parent goes away: the base
# class's destroy, not the widget's override. The panel is told to forget the
# widget first — at a real session exit nothing walks the list afterwards, and
# a dead actor left in it would log disposal warnings of its own.
ui_eval "const g = plugin('break-timer');
    panel._plugins = panel._plugins.filter(p => p.actor !== g);
    Object.getPrototypeOf(Object.getPrototypeOf(g)).destroy.call(g);
    'disposed'" >/dev/null

# Long enough for two ticks of the one-second source, had it survived.
sleep 3

if grep -q 'has been already disposed' "$GWP_UI_TMP/shell.log"; then
    fail "the tick ran against a disposed BreakTimerGraph (gwp-344)"
fi
_ui_log "ok - a disposal from C stops the tick"

if grep -q "JS ERROR.*gnome-widget-panel" "$GWP_UI_TMP/shell.log"; then
    fail "the extension logged a JS ERROR while the widget was disposed (see shell.log)"
fi
_ui_log "ok - no JS errors from the release"
