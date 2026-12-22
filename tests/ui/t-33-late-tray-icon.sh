#!/usr/bin/env bash
# @tag:ui-testing @tag:widget-app-notifications
# gwp-627: an application indicator whose icon arrives late must still show.
# ubuntu-appindicators creates the icon actor empty and sets its gicon only
# after the D-Bus proxy answers and the icon loads; the drawer copied an
# St.Icon only if its gicon was already set when it looked (500ms after the
# indicator appeared), so a slow app — and, in time, every app that
# re-registers — left an empty slot. Both orientations are checked: the bug
# was reported in a vertical panel but never depended on it.
source "$(dirname -- "${BASH_SOURCE[0]}")/lib.sh"
ui_start '{"schema":1,"plugins":[{"id":"app-notifications","enabled":true}]}'

add_indicator() { # role delay-ms (0 = icon set at once)
    ui_eval "(async () => {
        const PanelMenu = await import('resource:///org/gnome/shell/ui/panelMenu.js');
        const button = new PanelMenu.Button(0.5, '$1');
        const box = new St.BoxLayout();
        const icon = new St.Icon({style_class: 'system-status-icon'});
        box.add_child(icon);
        button.add_child(box);
        Main.panel.addToStatusArea('$1', button, 1, 'right');
        const set = () => { icon.icon_name = 'dialog-information-symbolic'; };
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

# A copied icon of the drawer clone for <role> that has a gicon.
shows_icon() { # role
    echo "(() => {
        const drawer = find(panel, x => x.name === 'IndicatorsDrawer');
        const clone = drawer && drawer._alwaysBox.get_children().find(b => b._role === '$1');
        return !!clone && find(clone, x => x instanceof St.Icon && x.gicon !== null) !== null;
    })()"
}

for orient in right horizontal; do
    ui_set orientation "$orient"
    add_indicator "appindicator-early-$orient" 0
    add_indicator "appindicator-late-$orient" 1500
    ui_wait_js "$(shows_icon "appindicator-early-$orient")" 10 \
        || fail "[$orient] an indicator with its icon already set was not shown"
    ui_wait_js "$(shows_icon "appindicator-late-$orient")" 10 \
        || fail "[$orient] an indicator whose icon arrived after 1.5s stayed empty"
    _ui_log "ok - [$orient] early and late tray icons both show"
    remove_indicator "appindicator-early-$orient"
    remove_indicator "appindicator-late-$orient"
done
