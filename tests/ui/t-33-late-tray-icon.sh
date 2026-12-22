#!/usr/bin/env bash
# @tag:ui-testing @tag:widget-app-notifications
# gwp-627: an application indicator whose icon arrives late must still show.
# ubuntu-appindicators creates the icon actor empty and sets its gicon only
# after the D-Bus proxy answers and the icon loads; the drawer copied an
# St.Icon only if its gicon was already set when it looked (500ms after the
# indicator appeared), so a slow app — and, in time, every app that
# re-registers — left an empty slot. Both orientations are checked: the bug
# was reported in a vertical panel but never depended on it.
# A pixmap icon (Telemost) arrives as the actor's `content`, not its `gicon`;
# the first fix copied such an icon twice — once per property — and the empty
# second copy showed as a gap under it. Each clone must hold exactly one icon.
source "$(dirname -- "${BASH_SOURCE[0]}")/lib.sh"
ui_start '{"schema":1,"plugins":[{"id":"app-notifications","enabled":true}]}'

add_indicator() { # role delay-ms (0 = icon set at once) kind (gicon|content)
    ui_eval "(async () => {
        const PanelMenu = await import('resource:///org/gnome/shell/ui/panelMenu.js');
        const Cogl = (await import('gi://Cogl')).default;
        const button = new PanelMenu.Button(0.5, '$1');
        const box = new St.BoxLayout();
        const icon = new St.Icon({style_class: 'system-status-icon'});
        box.add_child(icon);
        button.add_child(box);
        Main.panel.addToStatusArea('$1', button, 1, 'right');
        const set = '$3' === 'content'
            ? () => {
                // As ubuntu-appindicators shows a pixmap: image content, no gicon.
                const img = new St.ImageContent({preferredWidth: 16, preferredHeight: 16});
                img.set_bytes(global.stage.context.get_backend().get_cogl_context(),
                    new GLib.Bytes(new Uint8Array(16 * 16 * 4).fill(255)),
                    Cogl.PixelFormat.RGBA_8888, 16, 16, 16 * 4);
                icon.set({content: img, fallbackIconName: null});
            }
            : () => { icon.icon_name = 'dialog-information-symbolic'; };
        if ($2 > 0)
            GLib.timeout_add(GLib.PRIORITY_DEFAULT, $2, () => { set(); return GLib.SOURCE_REMOVE; });
        else
            set();
        return 'added';
    })()" >/dev/null || fail "could not add the fake indicator $1"
}

remove_indicator() { # role
    ui_eval "(() => { Main.panel.statusArea['$1']?.destroy(); return 'gone'; })()" >/dev/null
}

# The drawer clone for <role> holds exactly one icon copy, and it has an image.
shows_icon() { # role
    echo "(() => {
        const drawer = find(panel, x => x.name === 'IndicatorsDrawer');
        const clone = drawer && drawer._alwaysBox.get_children().find(b => b._role === '$1');
        if (!clone) return false;
        const icons = [];
        const walk = a => { for (const c of a.get_children()) { if (c instanceof St.Icon) icons.push(c); walk(c); } };
        walk(clone);
        return icons.length === 1 && icons[0].gicon !== null;
    })()"
}

for orient in right horizontal; do
    ui_set orientation "$orient"
    roles=()
    for kind in gicon content; do
        for when in early late; do
            delay=0; [[ $when == late ]] && delay=1500
            role="appindicator-$kind-$when-$orient"
            add_indicator "$role" "$delay" "$kind"
            roles+=("$role")
        done
    done
    for role in "${roles[@]}"; do
        ui_wait_js "$(shows_icon "$role")" 10 \
            || fail "[$orient] $role: not exactly one icon copy with an image"
    done
    _ui_log "ok - [$orient] themed and pixmap tray icons, early and late, show once each"
    for role in "${roles[@]}"; do remove_indicator "$role"; done
done
