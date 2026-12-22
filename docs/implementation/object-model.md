# Object model

`@tag:ui` `@tag:mechanism`

The project is authored in TypeScript under `extension-src/`. The build step
transpiles it to GJS-compatible JavaScript under `extension/`; only generated
JavaScript is installed into GNOME Shell.

## Build-time layout

- `extension-src/` — source of truth for TypeScript and static extension assets.
- `extension/` — generated install tree. Do not edit it directly; run
  `npm run build`.
- `gwp` — the root CLI: `build` recreates `extension/`, copying static assets
  and then running `tsc`; `install` installs npm dependencies if needed, builds,
  then copies the generated extension to
  `~/.local/share/gnome-shell/extensions/gnome-widget-panel@mpashka.github.com`;
  `dev`/`dev-install`/`dev-settings` drive the isolated dev shell
  ([`../process/development.md`](../process/development.md)).

The current migration intentionally keeps `// @ts-nocheck` in runtime files
because the panel uses many dynamic GObject fields and private GNOME Shell
objects. TypeScript is now the source format and build pipeline; strict typing
should be introduced incrementally around stable contracts first.

## Runtime objects

### `FloatingMiniPanelExtension`

GNOME Shell extension entrypoint. It owns enable/disable lifecycle, the
`AiCollector`, and a single `FloatingMiniPanel` instance that exists only while the
session is not locked: the extension stays enabled on the lock screen
(`unlock-dialog` session mode) so the collector keeps running, and the panel is
destroyed on lock and rebuilt on unlock (see
[`ai-collector.md`](ai-collector.md#lifecycle)).

### `FloatingMiniPanel`

Main panel actor. It owns:

- panel positioning and relocation. On startup the constructor restores the raw
  `pos-x`/`pos-y` and then calls `_relocate(false)` so the saved `aligned`
  snap position (edge snapping / centering) is re-applied after a reload. When
  `aligned === NONE` the panel keeps its exact stored (floating) position across
  restarts; only out-of-bounds positions are clamped back on screen. A resize
  relocates through `_scheduleRelocate()`, which keeps the id of its idle source
  in `_relocateIdleId` and drops it in `destroy()`: the callback returns
  `SOURCE_REMOVE`, so it removes itself only *after* running, and a `disable()`
  landing in between would run it against a destroyed panel (the failure class
  behind issue #7; EGO flags the untracked form as EGO-L-004). Holding one id
  also collapses the `notify::width` and `notify::height` a single resize emits
  into one relocate;
- visibility: the panel is shown (faded in) once the Shell has finished
  starting up and stays shown while the extension is enabled — in the overview
  too. There is no on/off/automatic mode and no Quick Settings tile (removed in
  issue #35); "off" is the Extensions app switch, "widgets out of the way" is
  the `collapsed` key, and the top bar belongs to `MainPanelController`. The
  `state` GSettings key that held the old mode is kept in the schema and read
  once on enable (`configStore.migrateTileTopBarMode`): Permanent hid the top
  bar on its own, so it becomes `main-panel = hide` and `state` is set to 0
  (`tests/ui/t-30-tile-migration.sh`);
- the GNOME top-bar behaviour controller (`MainPanelController`), driven by the
  `main-panel` GSettings enum;
- control button;
- configured plugin actors returned by `PluginManager`.

It also **live-reloads its widgets** when the `widgets` GSettings key changes
(edited directly with `gsettings`/`dconf` or through the settings UI), so
per-widget settings and add/remove/reorder/enable changes apply without a full
GNOME Shell reload. A `changed::widgets` signal on the panel's `Gio.Settings`
feeds a ~300 ms debounced timer that calls `_reloadPlugins()`. `_reloadPlugins()`
pre-validates the new value with `parseWidgetConfig()`, so an invalid or
half-written value keeps the current widgets untouched.

**Only the widgets that changed are rebuilt.** An edit rewrites the whole
`widgets` key, so rebuilding every actor restarted widgets nobody had edited:
their accumulated state (a graph's history, a running counter, a bound port)
went with the actor, and the panel visibly re-settled around the one widget
being adjusted. `PluginManager.updateConfiguredPlugins()` matches the new
configuration against the instances the panel holds by
`widgetInstanceKey()` — id plus canonicalized options — hands back the actors
whose entry is unchanged, and destroys the rest **before** building the
replacements, which is what lets a widget owning an exclusive resource (e.g.
`ai-agent-usage`'s localhost `Soup.Server`) rebind the port its predecessor
held. Nothing is destroyed before the matching is done, so a failure there
leaves the panel with exactly what it had. The panel then places every actor at
its configured position after the control button, reordering the reused ones
rather than recreating them. The signal handler and the debounce timer are
released in `destroy()`.

Every timer, signal, child actor and compositor override must be released in
`destroy()`.

🚨 **`destroy()` alone is not the whole teardown.** The host calls it, but
Clutter also disposes actors from C — the session ends, or a parent is
destroyed — and a JS `destroy()` override is not reached that way. What is
reached is the actor's `destroy` **signal**. A widget holding a repeating
`GLib` source therefore releases from a handler on that signal and lets
`destroy()` call the same release, which must be idempotent:
`breakTimerGraph.ts` `_release()` is the worked example, pinned down by
[`tests/ui/t-35-break-timer-disposed-from-c.sh`](../../tests/ui/t-35-break-timer-disposed-from-c.sh).
Without it the tick runs on a disposed actor and the journal fills with "has
been already disposed" (gwp-344, seen at a real logout). An actor parented
somewhere else — a tooltip or a `PopupMenu` under `Main.uiGroup`, a message in
the layout manager's chrome, a break screen in `modalDialogGroup` — can be
disposed *before* its owner, so the owner drops its reference from that actor's
own `destroy` signal: `clearOnDestroy()` in
[`../../extension-src/actorRelease.ts`](../../extension-src/actorRelease.ts).
Widgets that still rely on `destroy()` alone are listed in
[`../roadmap/backlog.md`](../roadmap/backlog.md).

### `MainPanelController`

Owns the GNOME Shell top bar (`Main.layoutManager.panelBox`, the "main panel")
independently of the floating mini panel. Lives in
[`../../extension-src/mainPanel.ts`](../../extension-src/mainPanel.ts) and is driven by
the `main-panel` GSettings enum via `FloatingMiniPanel`
(`_getMainPanelMode()` + `changed::main-panel`). Three modes:

- `visible` — leave the bar untouched;
- `hide` — keep it hidden (slid up, no strut, hidden even in the overview);
- `autohide` — hidden, but slid back in by a `Layout.PressureBarrier` on the top
  monitor edge and while the overview is open, then hidden again on pointer
  leave (a `PointerWatcher` + `Main.panel` `leave-event`, deferred while a
  top-bar menu is open).

It reimplements the proven core of the standalone **Hide Top Bar** extension
(pressure barrier + `panelBox.y` slide + `affectsStruts:false` chrome + overview
search-entry padding) minus intellihide, the keyboard shortcut and desktop-icons
integration. It is the only code that moves `panelBox`: the floating panel no
longer shoves the top bar itself, which is what used to let the former
Permanent mode and this controller fight over the same actor. Every barrier,
pointer watch, signal and timer is released in `destroy()`, which restores the
bar and its strut reservation.

GNOME Shell resets the bar behind the controller's back, so a hidden bar is
re-hidden on three signals: `monitors-changed` (`LayoutManager._monitorsChanged`
moves `panelBox` back to the monitor top and shows it — docking or undocking
the laptop used to bring the top bar back until relogin), a real
`panelBox` height change (another monitor scale; Clutter also emits
`notify::height` on a bare position change, which must not count), and
`notify::visible` (`LayoutManager._updateVisibility` shows chrome that tracks
fullscreen). Pinned by `tests/ui/t-32-top-bar-monitors-changed.sh`.

### `PluginManager`

Reads the `widgets` GSettings key via `configStore.ts`'s `loadWidgetConfig`,
falling back to the built-in default configuration when the key is empty. The
one-time legacy-file migration is a separate async step
(`migrateLegacyConfigIfNeeded`, run from `enable()`; see
[`architecture.md`](architecture.md)). The registry maps plugin IDs to
`extension-src/plugins/<plugin-id>/index.ts`.

Plugin `create(parent, options)` returns a GNOME Shell actor. Plugin order is
the order in the config file.

### `AlertButton`

The panel's alert mark, built by the panel itself and kept as its **last** child,
so the configured widgets keep child indices `1..n`. It is the second actor that
is not a plugin and not in the `widgets` key (the first is the `ControlButton`
below), because an alert has to reach a user who never configured a reporter for
it. It owns one `dash-label` tooltip in `Main.uiGroup` and one subscription to
the extension's `AlertRegistry`; both are released from the actor's `destroy`
**signal**, since the panel disposes its children from C and a JS `destroy()`
override would never run — and a leaked subscription would outlive the actor,
the registry being the extension's and not the panel's. Design:
[`alerts.md`](alerts.md).

### `ControlButton`

The panel handle/menu button. It owns drag/move actions and long-press/click
gestures. Its context menu holds a non-reactive header — the extension name, and
on the right the version with the release channel over the build's
`commit[-dirty]` (`systemInfo.versionDisplay()` / `buildIdDisplay()`, stacked
rather than joined so the row does not outgrow the menu, `@tag:build-stamp`) —
followed by the preset section (`_presetSection`, rebuilt from the `presets` key
on every open and empty while there are none, `@tag:presets`), "Collapse"/"Expand", "Settings…" (opens preferences), "Release notes",
"View on extensions.gnome.org", "Report a bug" and "Suggest a feature" (the last
two open the prefilled GitHub issue forms via `systemInfo`). The former
Auto-Position and Control-Functions menu sections were moved to the preferences
"Panel" page, while the equivalent mouse gestures still work.

Gesture notes:

- A plain left click on the handle is a no-op (it no longer toggles the overview
  or app grid); use a dedicated activities/gnome-menu widget for that.
- A plain right click reliably opens/closes the context menu every time. It
  snapshots the menu's open state on button press and toggles from that snapshot,
  avoiding a race with the panel menu-manager's `ClickGesture`, which closes an
  open menu on the same release.
- A **long** right-press does nothing. It used to hide the whole panel for five
  seconds (`_tmpHide`); that was removed — a panel that vanishes with no visible
  trigger and no setting cannot be found or undone by the user. Collapsing is an
  explicit menu action instead.
- The middle button still toggles orientation on long-press and the indicator
  drawer on click; the drawer toggle is inert while the panel is collapsed,
  since the drawer is hidden with every other widget.

#### Collapsed state

`collapsed` (boolean, GSettings) is the single source of truth. The panel's
`_applyChildVisibility()` hides every child except the `ControlButton` — the
alert mark included: collapsing is the user saying "out of my way", and a mark
that ignored it would be the panel arguing with a deliberate gesture — so what
remains on screen is the handle and its menu — the only way back. It is applied
at startup, on `changed::collapsed` (so `gsettings` or a second session applies
live) and again after a widget live-reload, because a newly built plugin actor
starts visible. It changes visibility only; callers relocate, since the panel's
size changed and startup must not relocate before the actor is on the stage. The
menu item's label is read from the panel each time the menu opens, so it always
names the action it will perform.

The same method resolves the second reason a widget may be off screen: a widget
that currently has nothing to show sets `selfHidden` on its own actor (see
[`../../extension-src/contracts.ts`](../../extension-src/contracts.ts)) and calls
the host's `updateWidgetVisibility()`, which re-resolves both reasons and
relocates. Visibility has one owner — the panel — because otherwise expanding a
collapsed panel put a self-hidden widget back on screen. The
[`version-status`](../../extension-src/plugins/version-status/README.md) widget is
the case that needs it: it is a warning, and a warning is shown only while it
stands (ux-principles `core.md`: a warning is shown only while it stands).

### `IndicatorsDrawer`

Reusable wrapper for role-filtered clones of GNOME panel indicators. Used by
`keyboard-layout`. (`app-notifications` used it until gwp-627; clones of the
top-bar tray icons stayed empty while the top bar was hidden.)

### `app-notifications`

Plugin-local objects: `AppNotifications` (the widget, an `St.BoxLayout` turned
by `setPanelLayout`), one `SniItemButton` per tray item, and `SniHost` — a
StatusNotifierItem host with no UI that follows the
`org.kde.StatusNotifierWatcher` (ubuntu-appindicators) and reports items added,
changed and removed. A button borrows the item's menu from its top-bar
indicator while open and hands it back on close. Everything is released from
the `destroy` signal. Design:
[`../../extension-src/plugins/app-notifications/README.md`](../../extension-src/plugins/app-notifications/README.md).

### `cpu-load-monitor`

Plugin-local object: `CpuGraph`.

Reads `/proc/stat`, samples aggregate CPU load, reads CPU temperature from
thermal zones and paints a compact graph with normal/warm/hot colors.

### `clock`

Plugin-local object: `DateButton`.

Wraps GNOME Shell `dateMenu`, redirects its menu source actor to the floating
panel button while the plugin is mapped, and restores the original source actor
on unmap/destroy.

### `ubuntu-system-status`

Plugin-local object: `QuickButton`.

Wraps GNOME Shell `quickSettings`, clones visible indicators, redirects menu
source actor while mapped, and restores original quick settings behavior on
destroy.

### `ai-agent-usage`

Plugin-local object: `AiAgentUsageGraph`.

Owns in-memory provider state and rendering:

- Claude Code provider: the widget starts a localhost `Soup.Server`, generates a
  session secret, writes the `~/.claude/gnome-widget-panel-claude-hook.js`
  command hook and receives statusLine JSON over HTTP. It answers with a status
  code and no body — the hook renders Claude's status line itself and reads only
  the code, as its evidence that delivery worked.
- Codex provider: the widget starts
  `plugins/ai-agent-usage/helpers/codex-usage-helper.gjs` as a `gjs -m` child
  process and reads stdout JSON Lines asynchronously.
- In-memory history must remain separate per provider (`codex`, `claude`,
  future providers). Rendering may merge histories into one visible graph, but
  each rendered segment must retain the winning provider identity and use that
  provider's configurable color.

No AI usage persistence/cache file is part of the active architecture.
