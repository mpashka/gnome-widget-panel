#!/usr/bin/env bash
# @tag:ui-testing @tag:widget-app-notifications
# gwp-627: app-notifications is its own StatusNotifierItem host. Against fake
# tray apps (sni-item.py) registered with the real ubuntu-appindicators
# watcher, in a vertical and a horizontal panel:
#   * themed and pixmap icons show, each item as exactly one button;
#   * an icon that arrives late (NewIcon) fills the button in — clones of the
#     top-bar icon left an empty slot for every slow app;
#   * a Passive item is hidden, NeedsAttention switches to the attention icon;
#   * a vanished app takes its button with it;
#   * left/middle/right click and scroll call Activate/SecondaryActivate/
#     ContextMenu/Scroll (the fake serves no menu, so nothing is borrowed).
source "$(dirname -- "${BASH_SOURCE[0]}")/lib.sh"
EXT=ubuntu-appindicators@ubuntu.com
if [[ ! -d "/usr/share/gnome-shell/extensions/$EXT" ]]; then
    _ui_log "skip - $EXT is not installed"
    exit 0
fi
ui_start '{"schema":1,"plugins":[{"id":"app-notifications","enabled":true}]}'
ui_eval "(() => { Main.extensionManager.enableExtension('$EXT'); return 'on'; })()" >/dev/null

SNI="$(dirname -- "${BASH_SOURCE[0]}")/sni-item.py"
CALLS="$GWP_UI_TMP/calls"
pids=()
item() { python3 -I "$SNI" "$@" & pids+=($!); }
item Themed Active themed "calls=$CALLS"
item Pixmap Active pixmap
item LateThemed Active themed icon-after=1500
item LatePixmap Active pixmap icon-after=1500
item Hidden Passive themed
item Alarm Active themed status-after=2500:NeedsAttention
item AlarmPixmap Active pixmap status-after=2500:NeedsAttention
item Fades Active themed status-after=2500:Passive
item Leaves Active pixmap
leaves_pid=${pids[-1]}

# All buttons of an item (by its Title), and the one icon of its button.
buttons() { echo "plugin('app-notifications').get_children().filter(b => b.accessible_name === '$1')"; }
# The item has exactly one button, it is shown, and its icon is <kind>:
# a themed icon called <name>, or a pixmap (an image content).
shows() { # title themed:<name>|pixmap
    local test
    case "$2" in
        pixmap) test="g instanceof St.ImageContent" ;;
        themed:*) test="g instanceof Gio.ThemedIcon && g.get_names()[0] === '${2#themed:}'" ;;
    esac
    echo "(() => {
        const all = $(buttons "$1");
        if (all.length !== 1 || !all[0].visible || !all[0].mapped) return false;
        const icons = [];
        const walk = a => { for (const c of a.get_children()) { if (c instanceof St.Icon) icons.push(c); walk(c); } };
        walk(all[0]);
        const g = icons.length === 1 ? icons[0].gicon : null;
        return !!g && ($test);
    })()"
}
hidden() { echo "$(buttons "$1").every(b => !b.visible)"; }

check_all() { # orientation label
    local title kind
    for pair in Themed:themed:dialog-information-symbolic Pixmap:pixmap \
                LateThemed:themed:dialog-information-symbolic LatePixmap:pixmap \
                Alarm:themed:dialog-warning-symbolic AlarmPixmap:pixmap; do
        title="${pair%%:*}"; kind="${pair#*:}"
        ui_wait_js "$(shows "$title" "$kind")" 20 \
            || fail "[$1] $title: not exactly one shown button with a $kind icon"
    done
    for title in Hidden Fades; do
        ui_wait_js "$(hidden "$title")" 10 || fail "[$1] the Passive item $title is shown"
    done
}

ui_set orientation right
ui_wait_js "plugin('app-notifications').orientation === Clutter.Orientation.VERTICAL" \
    || fail "the widget did not turn vertical with the panel"
check_all right
# The attention pixmap is the green one (A,R,G,B = 255,0,255,0).
ui_wait_js "(() => {
    const b = $(buttons AlarmPixmap)[0];
    return b._state.status === 'NeedsAttention' && b._state.attentionIconPixmap !== null;
})()" 10 || fail "the NeedsAttention pixmap item never switched to its attention pixmap"
_ui_log "ok - [right] themed, pixmap, late, attention and Passive items, one button each"

ui_set orientation horizontal
ui_wait_js "plugin('app-notifications').orientation === Clutter.Orientation.HORIZONTAL" \
    || fail "the widget did not return horizontal with the panel"
check_all horizontal
_ui_log "ok - [horizontal] the same, laid out across"

kill "$leaves_pid"
ui_wait_js "$(buttons Leaves).length === 0" 10 || fail "a vanished app kept its button"
_ui_log "ok - a vanished app takes its button with it"

ui_click_button "$(buttons Themed)[0]" Clutter.BUTTON_PRIMARY
ui_click_button "$(buttons Themed)[0]" Clutter.BUTTON_MIDDLE
ui_click_button "$(buttons Themed)[0]" Clutter.BUTTON_SECONDARY
# The pointer is still on the button: one wheel notch, as a smooth scroll
# (Mutter scales a virtual continuous scroll by 1/10).
ui_eval "(() => {
    globalThis._gwpVdev.notify_scroll_continuous(GLib.get_monotonic_time(), 0, 10,
        Clutter.ScrollSource.WHEEL, Clutter.ScrollFinishFlags.NONE);
    return 'scrolled';
})()" >/dev/null
for method in Activate SecondaryActivate ContextMenu Scroll; do
    ui_wait_js "(() => {
        const [ok, bytes] = GLib.file_get_contents('$CALLS');
        return ok && new TextDecoder().decode(bytes).split(String.fromCharCode(10)).includes('$method');
    })()" 5 || fail "the item never received $method"
done
_ui_log "ok - clicks and scroll reach the item as Activate, SecondaryActivate, ContextMenu, Scroll"

kill "${pids[@]}" 2>/dev/null || true
if grep -q "JS ERROR.*gnome-widget-panel" "$GWP_UI_TMP/shell.log"; then
    fail "extension logged a JS ERROR (see shell.log)"
fi
_ui_log "ok - no extension JS errors in shell log"
