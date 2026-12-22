#!/usr/bin/env bash
# @tag:ui-testing @tag:widget-break-timer @tag:widget-app-notifications @tag:widget-ubuntu-system-status
# What a widget must survive in the VERTICAL strip, from three bugs seen there:
#   * the break-timer graph was allocated 12 of the strip's 20px (the side
#     margin never swapped with the orientation) and kept drawing its requested
#     32x16, so the last of its stacked bars — the yellow daily one — fell off
#     the edge and showed as a single pixel;
#   * every tray icon is its own `.btn`, whose vertical padding stacked
#     on the icon's own and pushed neighbouring app-notification icons 44px
#     apart;
#   * a cloned quick-settings label ("100%") needs 40px, so in the 20px strip
#     Pango ellipsized it to a bare "…" — three dots and no reading.
source "$(dirname -- "${BASH_SOURCE[0]}")/lib.sh"
ui_start '{"schema":1,"plugins":[
  {"id":"break-timer","enabled":true,"options":{}},
  {"id":"app-notifications","enabled":true},
  {"id":"ubuntu-system-status","enabled":true}
]}'

ui_set orientation right
ui_wait_js 'panel.orientation === 1' || fail "the panel did not turn vertical"
ui_wait_js "plugin('break-timer')._rotated === true" \
    || fail "the break-timer graph was not told the panel is vertical"

# --- the graph gets the strip's full thickness, and draws into it -----------
strip="$(ui_eval "panel.width")"
graph="$(ui_eval "plugin('break-timer').get_allocation_box().get_width()")"
[[ "$graph" -ge 16 ]] \
    || fail "the graph got ${graph}px of the ${strip}px strip, less than its 16px thickness"
_ui_log "ok - the graph gets ${graph}px of the ${strip}px strip"

# The drawing box itself follows the surface rather than the requested size, so
# a narrower allocation scales the bars instead of pushing the last one off the
# edge; that mapping is pinned by tests/panelRotation.test.mjs.

# --- tray icons are not pushed apart ---------------------------------------
# A fake tray app (a StatusNotifierItem), since a headless session has none;
# ubuntu-appindicators is the watcher app-notifications reads it from.
EXT=ubuntu-appindicators@ubuntu.com
if [[ -d "/usr/share/gnome-shell/extensions/$EXT" ]]; then
    ui_eval "(() => { Main.extensionManager.enableExtension('$EXT'); return 'on'; })()" >/dev/null
    python3 -I "$(dirname -- "${BASH_SOURCE[0]}")/sni-item.py" Fake Active themed &
    TRAY="plugin('app-notifications').get_children().find(b => b.accessible_name === 'Fake' && b.mapped)"
    ui_wait_js "!!($TRAY)" 20 || fail "the fake tray app never got a button"
    tray_height="$(ui_eval "($TRAY).get_allocation_box().get_height()")"
    # 44px was the bug; the quick-settings icons in the same strip sit 28px apart.
    [[ "$tray_height" -le 32 ]] \
        || fail "a tray icon takes ${tray_height}px of the strip (was 44px, wanted <= 32)"
    _ui_log "ok - a tray icon takes ${tray_height}px of the strip"
else
    _ui_log "skip - $EXT is not installed: no tray icon to measure"
fi

# --- a cloned quick-settings label reads down the strip ---------------------
# The battery percentage is hidden in a headless session; show it, so the label
# the bug was about actually exists.
ui_eval "(() => {
    let shown = 0;
    for (const ind of Main.panel.statusArea.quickSettings._indicators) {
        if (ind._percentageLabel) {
            ind._percentageLabel.text = '100%';
            ind._percentageLabel.visible = true;
            shown += 1;
        }
    }
    return shown;
})()" >/dev/null

ui_wait_js "(() => {
    const quick = find(panel, x => x.name === 'quickBtn');
    return quick.get_children().some(c => typeof c.setPanelLayout === 'function');
})()" || fail "the quick button has no drawn label to turn"

assert_true "(() => {
    const quick = find(panel, x => x.name === 'quickBtn');
    const label = quick.get_children().find(c => typeof c.setPanelLayout === 'function');
    // Turned: the text runs ALONG the strip, and costs it only its glyph
    // height — an upright label would be 40px wide and ellipsize to '…'.
    return label._rotated === true &&
        label.height > label.width &&
        label.width <= panel.width;
})()" "the cloned quick-settings label turns with the strip instead of ellipsizing"

# --- back to horizontal, unchanged -----------------------------------------
ui_set orientation horizontal
ui_wait_js 'panel.orientation === 0' || fail "the panel did not return horizontal"
assert_true "(() => {
    const g = plugin('break-timer');
    const box = g.get_allocation_box();
    return g._rotated === false && box.get_width() >= 32 && box.get_height() >= 16;
})()" "the graph is back to its full size in a horizontal panel"

assert_true "(() => {
    const quick = find(panel, x => x.name === 'quickBtn');
    const label = quick.get_children().find(c => typeof c.setPanelLayout === 'function');
    return label._rotated === false && label.width > label.height;
})()" "the cloned label reads across in a horizontal panel"

if grep -q "JS ERROR.*gnome-widget-panel" "$GWP_UI_TMP/shell.log"; then
    fail "extension logged a JS ERROR (see shell.log)"
fi
_ui_log "ok - no extension JS errors in shell log"
