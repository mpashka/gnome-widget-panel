#!/usr/bin/env bash
# @tag:ui-testing
#
# UI test harness library for GNOME Widget Panel. See docs/testing/ui-testing.md.
#
# A test sources this file and calls `ui_start`; the harness then re-executes
# the test inside its own `dbus-run-session`, boots a fully isolated headless
# GNOME Shell (own D-Bus bus, own XDG_DATA_HOME extensions dir, own dconf
# profile carrying the whole configuration incl. the `widgets` key) with the
# panel extension and
# the test-driver extension (tests/ui/driver) enabled, and gives the test:
#
#   ui_eval 'JS'          run JS inside the shell (driver Eval; `find`, `panel`
#                         and `plugin(id)` helpers are pre-defined; a returned
#                         Promise is awaited); prints the JSON result
#   ui_eval_raw 'JS'      same, without the prelude
#   ui_wait_js 'EXPR' [s] poll until EXPR evals to true (default 10 s)
#   ui_set KEY VAL        gsettings set on the panel schema (test profile)
#   ui_get KEY            gsettings get on the panel schema
#   ui_click 'ACTOR_JS'   click the actor's center with a virtual pointer
#   ui_drag 'ACTOR_JS' OX OY DX DY  press inside the actor and drag by (dx, dy)
#   ui_park_pointer       move the pointer away, letting the last gesture settle
#   ui_screenshot FILE    write a PNG of the whole stage
#   ui_config_write JSON  overwrite the `widgets` GSettings key (live-reload)
#   assert_eq GOT WANT LABEL / assert_contains HAY NEEDLE LABEL /
#   assert_true 'EXPR' LABEL / fail MSG
#
# GWP_UI_SECOND_MONITOR=WxH, set before ui_start, adds a second monitor.
#
# Nothing here touches the user's real session, config, state or dconf, except
# one throwaway dconf database file (~/.config/dconf/gwpuitest).
set -euo pipefail

GWP_UI_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
GWP_UUID="gnome-widget-panel@mpashka.github.com"
GWP_DRIVER_UUID="gwp-test-driver@gwp.test"
GWP_SCHEMA="org.gnome.shell.extensions.floating-mini-panel"
GWP_UI_MONITOR="${GWP_UI_MONITOR:-1280x720}"
GWP_UI_BOOT_TIMEOUT="${GWP_UI_BOOT_TIMEOUT:-60}"

# JS prelude available to every ui_eval script.
GWP_JS_PRELUDE='const find=(a,f)=>{if(f(a))return a;for(const c of a.get_children()){const r=find(c,f);if(r)return r;}return null;};const panel=find(global.stage,x=>x.name==="FloatingMiniPanel");const plugin=id=>panel&&find(panel,x=>x._panelPluginId===id);'

_ui_log() { printf '%s\n' "$*" >&2; }

fail() {
    _ui_log "FAIL: $*"
    if [[ -n "${GWP_UI_TMP:-}" && -f "$GWP_UI_TMP/shell.log" ]]; then
        _ui_log "--- shell.log tail ---"
        tail -n 25 "$GWP_UI_TMP/shell.log" >&2 || true
    fi
    exit 1
}

# ---------------------------------------------------------------------------
# Session bootstrap
# ---------------------------------------------------------------------------

_ui_teardown() {
    local code=$?
    trap - EXIT INT TERM
    if [[ -n "${GWP_UI_SHELL_PID:-}" ]]; then
        kill "$GWP_UI_SHELL_PID" 2>/dev/null || true
        wait "$GWP_UI_SHELL_PID" 2>/dev/null || true
    fi
    if [[ $code -ne 0 || -n "${GWP_UI_KEEP:-}" ]]; then
        _ui_log "artifacts kept in: ${GWP_UI_TMP:-<none>}"
    elif [[ -n "${GWP_UI_TMP:-}" ]]; then
        rm -rf "$GWP_UI_TMP"
    fi
    exit "$code"
}

# ui_start [config-json]
# Re-execs the calling test under dbus-run-session, then boots the shell.
ui_start() {
    local config_json="${1:-$(_ui_default_config)}"

    if [[ -z "${GWP_UI_IN_SESSION:-}" ]]; then
        export GWP_UI_IN_SESSION=1
        exec dbus-run-session -- bash "$0"
    fi

    GWP_UI_TMP="$(mktemp -d /tmp/gwp-ui.XXXXXX)"
    export GWP_UI_TMP
    trap _ui_teardown EXIT INT TERM

    # Isolated state dir. The break-timer widget persists its counters to
    # $XDG_STATE_HOME/gnome-widget-panel/break-timer.json and restores them at
    # start, so without this the tests read and OVERWRITE the counters of the
    # real session — and inherit whatever the previous run left, which made
    # t-18's opening assertions depend on run history.
    export XDG_STATE_HOME="$GWP_UI_TMP/state"
    mkdir -p "$XDG_STATE_HOME"

    # Isolated extensions dir: panel build + test driver.
    export XDG_DATA_HOME="$GWP_UI_TMP/data"
    mkdir -p "$XDG_DATA_HOME/gnome-shell/extensions"
    ln -sfn "$GWP_UI_ROOT/extension" \
        "$XDG_DATA_HOME/gnome-shell/extensions/$GWP_UUID"
    ln -sfn "$GWP_UI_ROOT/tests/ui/driver/$GWP_DRIVER_UUID" \
        "$XDG_DATA_HOME/gnome-shell/extensions/$GWP_DRIVER_UUID"

    # Isolated dconf profile (one throwaway db: ~/.config/dconf/gwpuitest).
    printf 'user-db:gwpuitest\n' > "$GWP_UI_TMP/dconf-profile"
    export DCONF_PROFILE="$GWP_UI_TMP/dconf-profile"
    export GSETTINGS_SCHEMA_DIR="$GWP_UI_ROOT/extension/schemas"

    # Widget config lives in the `widgets` GSettings key of the isolated dconf
    # profile (single storage for ALL settings); the panel live-reloads on the
    # changed::widgets signal.

    [[ -d "$GWP_UI_ROOT/extension/schemas" ]] || \
        fail "extension/ not built; run npm run build (or tests/ui/run.sh)"
    rm -f "${XDG_RUNTIME_DIR:-/run/user/$(id -u)}/gnome-shell-disable-extensions"

    # The throwaway dconf db persists across tests AND across runs, so every
    # panel key must start from a known state. Reset the whole schema rather
    # than listing keys: an enumerated reset silently goes stale when a key is
    # added, and one test then inherits another's state (a leaked `collapsed`
    # left later tests with an invisible, unclickable panel).
    gsettings reset-recursively "$GWP_SCHEMA"

    gsettings set org.gnome.shell disable-user-extensions false
    gsettings set org.gnome.shell disable-extension-version-validation true \
        2>/dev/null || true
    gsettings set org.gnome.shell enabled-extensions \
        "['$GWP_UUID','$GWP_DRIVER_UUID']"
    gsettings set org.gnome.shell welcome-dialog-last-shown-version '"999"' \
        2>/dev/null || true
    # Values the tests rely on that differ from the schema defaults (the reset
    # above already restored everything else, `collapsed` included).
    ui_config_write "$config_json"
    ui_set state 0
    ui_set orientation horizontal
    ui_set content-padding 0
    ui_set aligned 0
    ui_set pos-x 20
    ui_set pos-y 20

    gnome-shell --headless --virtual-monitor "$GWP_UI_MONITOR" \
        ${GWP_UI_SECOND_MONITOR:+--virtual-monitor "$GWP_UI_SECOND_MONITOR"} \
        >"$GWP_UI_TMP/shell.log" 2>&1 &
    GWP_UI_SHELL_PID=$!

    _ui_wait_driver
    ui_wait_js 'panel !== null && panel.mapped' 20 \
        || fail "panel actor did not appear/map"
}

_ui_default_config() {
    cat <<'JSON'
{"schema":1,"plugins":[
  {"id":"cpu-load-monitor","enabled":true},
  {"id":"clock","enabled":true},
  {"id":"gnome-action","enabled":true,"options":{"action":"overview"}}
]}
JSON
}

_ui_wait_driver() {
    local deadline=$((SECONDS + GWP_UI_BOOT_TIMEOUT)) out
    while ((SECONDS < deadline)); do
        kill -0 "$GWP_UI_SHELL_PID" 2>/dev/null || fail "gnome-shell exited during boot"
        out="$(ui_eval_raw '1+1' 2>/dev/null)" && [[ "$out" == "2" ]] && return 0
        sleep 0.5
    done
    fail "test driver did not come up within ${GWP_UI_BOOT_TIMEOUT}s"
}

# ---------------------------------------------------------------------------
# Shell interaction
# ---------------------------------------------------------------------------

# Evaluate JS in the shell (no prelude). Prints the JSON result.
# The driver base64-encodes the payload (see driver/…/extension.js), so the
# gdbus reply is always exactly "(true, 'BASE64')" / "(false, 'BASE64')" with a
# quote/backslash-free payload — safe to strip with sed and decode.
ui_eval_raw() {
    local out payload
    out="$(gdbus call --session --dest org.gwp.TestDriver \
        --object-path /org/gwp/TestDriver \
        --method org.gwp.TestDriver.Eval "$1" 2>&1)" || {
        _ui_log "ui_eval: gdbus call failed: $out"
        return 1
    }
    payload="$(printf '%s' "$out" \
        | sed -e "s/^(\(true\|false\), '//" -e "s/')\$//" | base64 -d)"
    if [[ "$out" == "(true, '"* ]]; then
        printf '%s\n' "$payload"
    else
        _ui_log "ui_eval: eval error: $payload"
        return 1
    fi
}

# Evaluate JS with the `find`/`panel`/`plugin(id)` prelude.
ui_eval() {
    ui_eval_raw "$GWP_JS_PRELUDE $1"
}

# Poll until a JS expression evaluates to true. ui_wait_js 'EXPR' [timeout_s]
ui_wait_js() {
    local expr="$1" timeout="${2:-10}" deadline out
    deadline=$((SECONDS + timeout))
    while ((SECONDS < deadline)); do
        out="$(ui_eval "!!($expr)" 2>/dev/null)" || out=""
        [[ "$out" == "true" ]] && return 0
        sleep 0.3
    done
    _ui_log "ui_wait_js: timed out after ${timeout}s waiting for: $expr"
    return 1
}

ui_set() { gsettings set "$GWP_SCHEMA" "$1" "$2"; }
ui_get() { gsettings get "$GWP_SCHEMA" "$1"; }

# Click the center of an actor with a virtual pointer device.
# ui_click "plugin('gnome-action')"
ui_click() {
    ui_click_button "$1" Clutter.BUTTON_PRIMARY
}

# Press and (after an optional hold in ms, default 0) release a button on the
# center of an actor with a virtual pointer device. Use a non-zero hold to
# exercise click-vs-long-press timing (e.g. the drag-handle's secondary-click
# context menu vs. its temporary-hide long-press, see t-10).
# ui_click_button "plugin('ctlBtn')" Clutter.BUTTON_SECONDARY 300
ui_click_button() {
    local actor_js="$1" button="${2:-Clutter.BUTTON_PRIMARY}" hold_ms="${3:-0}"
    # Eval runs via indirect eval (driver/…/extension.js), i.e. plain top-level
    # sloppy-mode code — a bare top-level `await` is a syntax error there. Wrap
    # the hold delay in an async IIFE instead; the driver awaits the returned
    # Promise like any other thenable result.
    ui_eval "
        (async () => {
            const a = ($actor_js);
            if (!a) throw new Error('ui_click_button: actor not found');
            const [ax, ay] = a.get_transformed_position();
            const cx = ax + a.width / 2, cy = ay + a.height / 2;
            const seat = Clutter.get_default_backend().get_default_seat();
            globalThis._gwpVdev ??=
                seat.create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
            const d = globalThis._gwpVdev;
            // Virtual-device events are timestamped in MONOTONIC MICROSECONDS
            // (GLib.get_monotonic_time), NOT global.get_current_time(): in the
            // headless test session there is no event being processed, so
            // get_current_time() returns 0 (Clutter.CURRENT_TIME). Mutter then
            // never routes the injected press/motion to an actor (the whole
            // gesture is silently dropped), so a click/hold appears to do
            // nothing. A real monotonic-us timestamp makes delivery work.
            const t = () => GLib.get_monotonic_time();
            // Move the pointer to the target, yielding to the main loop between
            // and after motions. Two things make this necessary in the headless
            // session: (1) the FIRST absolute motion of a session applies only
            // the X coordinate and clamps Y to 0, so a single motion leaves the
            // pointer off-target — a second motion to the same point settles it;
            // (2) Mutter must re-pick the actor under the new pointer position
            // before the press, or the button is delivered against the stale
            // pre-motion pick and misses the target actor.
            d.notify_absolute_motion(t(), cx, cy);
            await new Promise(res => setTimeout(res, 10));
            d.notify_absolute_motion(t(), cx, cy);
            await new Promise(res => setTimeout(res, 10));
            d.notify_button(t(), $button, Clutter.ButtonState.PRESSED);
            await new Promise(res => setTimeout(res, $hold_ms));
            d.notify_button(t(), $button, Clutter.ButtonState.RELEASED);
            return {x: cx, y: cy};
        })()
    "
}

# Move the pointer into the bottom-left corner and let the main loop settle.
# Not the top-left one: the GNOME top bar is on screen there, and a pointer
# parked on it opens the overview, which closes any open menu.
# Call this between two injected gestures: the previous release is still being
# dispatched when the next ui_eval returns, and a gesture started on top of it
# is delivered against stale pick/grab state (a click that never clicks, a drag
# that never drags).
ui_park_pointer() {
    ui_eval "
        (async () => {
            const seat = Clutter.get_default_backend().get_default_seat();
            globalThis._gwpVdev ??=
                seat.create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
            globalThis._gwpVdev.notify_absolute_motion(
                GLib.get_monotonic_time(), 2, global.stage.height - 2);
            await new Promise(res => setTimeout(res, 120));
            return 'parked';
        })()
    " >/dev/null
}

# Press inside an actor at (offset_x, offset_y) from its top-left corner, move
# the pointer by (dx, dy) in small steps, then release — a mouse drag.
# ui_drag "plugin('break-timer')._reminderUi._message" 10 8 150 60
ui_drag() {
    local actor_js="$1" ox="${2:-10}" oy="${3:-10}" dx="${4:-100}" dy="${5:-100}"
    # See ui_click_button for why the timestamps and the double motion matter.
    ui_eval "
        (async () => {
            const a = ($actor_js);
            if (!a) throw new Error('ui_drag: actor not found');
            const [ax, ay] = a.get_transformed_position();
            const px = Math.round(ax + $ox), py = Math.round(ay + $oy);
            const seat = Clutter.get_default_backend().get_default_seat();
            globalThis._gwpVdev ??=
                seat.create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
            const d = globalThis._gwpVdev;
            const t = () => GLib.get_monotonic_time();
            d.notify_absolute_motion(t(), px, py);
            await new Promise(res => setTimeout(res, 20));
            d.notify_absolute_motion(t(), px, py);
            await new Promise(res => setTimeout(res, 20));
            d.notify_button(t(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.PRESSED);
            await new Promise(res => setTimeout(res, 20));
            const steps = 5;
            for (let i = 1; i <= steps; i++) {
                d.notify_absolute_motion(t(),
                    px + ($dx * i) / steps, py + ($dy * i) / steps);
                await new Promise(res => setTimeout(res, 20));
            }
            d.notify_button(t(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.RELEASED);
            await new Promise(res => setTimeout(res, 20));
            return {from: [px, py], by: [$dx, $dy]};
        })()
    "
}

# Write a full-stage PNG. ui_screenshot /path/out.png
# The path is interpolated into a JS string literal, so reject characters that
# would break out of it (harness paths come from mktemp and are always safe).
ui_screenshot() {
    local path="$1"
    [[ "$path" == *"'"* || "$path" == *'\'* ]] && \
        fail "ui_screenshot: unsafe character in path: $path"
    ui_eval_raw "
        (async () => {
            const sc = new Shell.Screenshot();
            const [content] = await sc.screenshot_stage_to_content();
            const texture = content.get_texture();
            const stream = Gio.File.new_for_path('$path')
                .replace(null, false, Gio.FileCreateFlags.NONE, null);
            await new Promise((res, rej) =>
                Shell.Screenshot.composite_to_stream(
                    texture, 0, 0,
                    texture.get_width(), texture.get_height(),
                    1, null, 0, 0, 1, stream,
                    (o, r) => {
                        try {
                            Shell.Screenshot.composite_to_stream_finish(r);
                            res();
                        } catch (e) { rej(e); }
                    }));
            stream.close(null);
            return 'ok';
        })()
    " >/dev/null
    [[ -s "$path" ]] || fail "screenshot not written: $path"
}

# Overwrite the `widgets` GSettings key (triggers the panel's live-reload).
ui_config_write() {
    gsettings set "$GWP_SCHEMA" widgets "$1"
}

# ---------------------------------------------------------------------------
# Assertions
# ---------------------------------------------------------------------------

assert_eq() { # got want label
    [[ "$1" == "$2" ]] || fail "$3: expected '$2', got '$1'"
    _ui_log "ok - $3"
}

assert_contains() { # haystack needle label
    [[ "$1" == *"$2"* ]] || fail "$3: '$1' does not contain '$2'"
    _ui_log "ok - $3"
}

assert_true() { # js-expr label
    local out
    out="$(ui_eval "!!($1)")" || fail "$2: eval failed"
    [[ "$out" == "true" ]] || fail "$2: expected true, got '$out' for: $1"
    _ui_log "ok - $2"
}
