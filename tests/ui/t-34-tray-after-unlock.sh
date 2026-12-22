#!/usr/bin/env bash
# @tag:ui-testing @tag:widget-app-notifications @tag:main-panel
# gwp-627: with the GNOME top bar hidden (`main-panel = hide`), tray icons were
# gone after a screen unlock. Locking disables ubuntu-appindicators (it has no
# unlock-dialog mode); unlocking re-enables it, every tray app re-registers, and
# its top-bar icon loads the image only once mapped — never, while the top bar
# is hidden with `panelBox.hide()`. Icons copied from the top bar stayed empty;
# app-notifications now reads the items itself (StatusNotifierItem host), so the
# top bar stays hidden and the icon still shows. Lock/unlock is stood in for by
# disabling and re-enabling the real ubuntu-appindicators with a pixmap tray app
# (like Telemost) running. With the bar hidden, the item's menu — built by
# ubuntu-appindicators for its hidden top-bar indicator — opens from our button
# and is handed back on close.
source "$(dirname -- "${BASH_SOURCE[0]}")/lib.sh"
EXT=ubuntu-appindicators@ubuntu.com
if [[ ! -d "/usr/share/gnome-shell/extensions/$EXT" ]]; then
    _ui_log "skip - $EXT is not installed"
    exit 0
fi
ui_start '{"schema":1,"plugins":[{"id":"app-notifications","enabled":true}]}'
ui_set orientation left

ui_eval "(() => { Main.extensionManager.enableExtension('$EXT'); return 'on'; })()" >/dev/null
python3 -I "$(dirname -- "${BASH_SOURCE[0]}")/sni-item.py" Telemost Active pixmap menu=Open &
SNI=$!

BUTTON="plugin('app-notifications').get_children().find(b => b.accessible_name === 'Telemost')"
# The app-notifications button of the tray app is shown and has an image.
SHOWN="(() => {
    const button = $BUTTON;
    return !!button && button.mapped &&
        find(button, x => x instanceof St.Icon && x.gicon !== null) !== null;
})()"

ui_wait_js "$SHOWN" 20 || fail "the tray icon never showed with the top bar visible"
_ui_log "ok - the tray icon shows with the top bar visible"

ui_set main-panel hide
ui_wait_js "!Main.layoutManager.panelBox.visible" \
    || fail "main-panel hide did not hide the top bar"

ui_eval "(() => { Main.extensionManager.disableExtension('$EXT'); return 'off'; })()" >/dev/null
ui_wait_js "!($BUTTON)" 10 || fail "the button outlived the watcher"
ui_eval "(() => { Main.extensionManager.enableExtension('$EXT'); return 'on'; })()" >/dev/null
ui_wait_js "$SHOWN" 20 \
    || fail "after the indicators were re-created with the top bar hidden, the tray icon stayed empty"
assert_true "!Main.layoutManager.panelBox.visible" "the top bar is still hidden"
_ui_log "ok - the tray icon is back after a re-registration with the top bar hidden"

# --- the item's menu opens from our button, and goes back on close ----------
MENU="Object.entries(Main.panel.statusArea).find(([role]) => role.startsWith('appindicator-'))?.[1]?.menu"
ui_wait_js "!!($MENU) && !($MENU).isEmpty()" 10 \
    || fail "ubuntu-appindicators built no menu for the tray app"
ui_click_button "$BUTTON" Clutter.BUTTON_SECONDARY
ui_wait_js "($MENU).isOpen && ($MENU).sourceActor === $BUTTON" 5 \
    || fail "a right click did not open the item's menu from our button"
assert_true "(() => {
    const [bx, by] = ($BUTTON).get_transformed_position();
    const [mx, my] = ($MENU).actor.get_transformed_position();
    // The panel stands at the left edge: the menu opens beside the button.
    return mx >= bx + ($BUTTON).width - 1 && Math.abs(my - by) < 200;
})()" "the menu opens beside our button, not at the hidden top bar"
ui_eval "(() => { ($MENU).close(); return 'closed'; })()" >/dev/null
ui_wait_js "!($MENU).isOpen && ($MENU).sourceActor !== $BUTTON" 5 \
    || fail "the menu was not handed back to its top-bar indicator after closing"
_ui_log "ok - the item's menu opens beside our button and is handed back on close"

kill "$SNI" 2>/dev/null || true
if grep -q "JS ERROR.*gnome-widget-panel" "$GWP_UI_TMP/shell.log"; then
    fail "extension logged a JS ERROR (see shell.log)"
fi
_ui_log "ok - no extension JS errors in shell log"
