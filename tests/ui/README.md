# tests/ui — headless GNOME Shell UI tests

`@tag:ui-testing`

The bare table of contents is [`index.md`](index.md).

Back to [tests](../index.md). Concept, options analysis and how-to:
[`../../docs/testing/ui-testing.md`](../../docs/testing/ui-testing.md).

## Files

- [`run.sh`](run.sh) — regression runner (`npm run test:ui`); builds, then runs
  every `t-*.sh` in its own isolated headless shell session.
- [`lib.sh`](lib.sh) — harness library: session bootstrap (`ui_start`), shell
  JS evaluation (`ui_eval`), polling waits, GSettings helpers, virtual-pointer
  clicks (`ui_click` primary-button shorthand, `ui_click_button` for another
  button and/or a press-and-hold duration, `ui_drag` for a press-move-release
  drag), screenshots, assertions.
- [`cpu-bench.sh`](cpu-bench.sh) — CPU measuring stand, not a regression test:
  boots the same isolated headless shell for one scenario (no extensions, the
  panel alone, one widget, a full set, the agent-status pulse forced on) and
  prints what that shell's own process cost over a window. See
  [`../../docs/testing/cpu-cost.md`](../../docs/testing/cpu-cost.md).
- `t-01-panel-loads.sh` — panel loads, widgets in config order, no JS errors.
- `t-02-orientation-live.sh` — `orientation` setting applies live; graphs rotate;
  the standing strip is as thick as the lying one is tall (per-orientation sizing
  in `stylesheet.css`).
- `t-03-content-padding-live.sh` — `content-padding` applies/clears live.
- `t-04-position-preset.sh` — `aligned` snap positions snap the panel.
- `t-05-config-live-reload.sh` — `widgets` GSettings key edits live-reload;
  a widget whose options did not change keeps its actor (only the edited one is
  rebuilt); reordering moves actors instead of recreating them; broken config is
  ignored.
- `t-06-gnome-action-click.sh` — virtual-pointer click opens the overview.
- `t-07-screenshot-smoke.sh` — stage renders and captures to a non-uniform PNG.
- `t-08-all-widgets.sh` — every registered widget loads in one panel, no JS errors.
- `t-09-live-reload-ai-widgets.sh` — the AI collector survives a widget config
  reload, outlives every AI widget being removed, and what it collected meanwhile
  is there when a widget comes back.
- `t-10-right-click-menu.sh` — the menu header names the running build (version,
  and the commit from `build-stamp.json` on its own line); a right-click on the
  drag handle (`ctlBtn`) held slightly longer than an instant tap still
  opens/closes its context menu
  (issue #3, `controlButton.ts` `LONGPRESS_MS`), and a genuine long right-press
  now does nothing at all: the temporary-hide it used to fire was replaced by the
  explicit Collapse/Expand item (`t-15-collapse.sh`).
- `t-11-drag-starts-immediately.sh` — dragging the drag handle starts on the
  first pointer movement, not after the `LONGPRESS_MS` timer, so raising that
  threshold for right-click does not make the widget feel "glued" (issue #3
  follow-up, `controlButton.ts` MOTION handler).
- `t-13-disable-enable-no-crash.sh` — disabling and re-enabling the extension
  (the panel teardown a screen lock also drives) does not throw; the panel
  returns and no `super.destroy` / JS error is logged (issue #7 regression).
- `t-14-agent-status-merge.sh` — ai-agent-status collapses several sessions into
  one dot showing the most-urgent state (priority `waiting > idle > thinking`),
  statusline activity never demotes `waiting`, and the placeholder returns when
  empty.
- `t-15-collapse.sh` — the Collapse/Expand menu item on the drag handle: only
  the handle stays visible, its menu still opens (the only way back), the state
  persists in the `collapsed` key, expanding restores every widget, and a widget
  live-reload does not silently expand a collapsed panel.
- `t-16-clock-markup.sh` — the clock's markup subset: the default weight is
  plain (the shell theme's bold on `.button` must not reach the clock), bold
  widens the **size request** (measuring plain text would clip it), a colour span
  is accepted, and invalid markup falls back to the plain time instead of
  blanking the widget.
- `t-17-menu-size-stable.sh` — the gnome-menu popup asks for the same size for
  every category and fits the monitor work area; a popup that grew with the
  selection moved its own rows out from under the pointer and shook.
- `t-18-break-timer-reminders.sh` — the break reminders: the focus-free warning
  (no grab, no key focus), the modal break screen that takes input and resets
  the timer when served, postpone keeping the break owed, skip starting the
  interval over, a suppressed break screen degrading to the message, a session
  inhibitor or a manual pause silencing both stages while the counters run on,
  the pause also holding a session inhibitor (and handing the screen back on
  resume and on its own expiry, without waiting for the stale IsInhibited poll),
  the warning yielding exactly once when the pointer reaches it (and only then
  growing its Postpone/Skip buttons — before the flight it is a bare hint),
  its Postpone and Skip answering a **real pointer click** (an ancestor consuming the press
  cancels St.Button's ClutterClickGesture, so a direct `onSkip()` call proves
  nothing) while a drag of its body moves it and fires neither, the right-click
  menu building with the configured pause lengths, and the end of the working day
  (nothing before the deadline, the daily reminder and a full bar after it, and
  silence with the limit switched off)
  (`@tag:widget-break-timer`, `@tag:session-inhibitor`). 🚨 **Flaky** at `:45`:
  the widget's own tick is frozen only at `:157`, so a stray real tick makes the
  first break read `0:09` instead of `0:10` — see
  [`../../docs/roadmap/backlog.md`](../../docs/roadmap/backlog.md).
- `t-19-caffeine-duration.sh` — caffeine's timed keep-awake: the right-click
  menu of durations, the deadline and auto-off timer a duration arms, and
  turning it off clearing both. The shared `SessionInhibitor`'s D-Bus calls are
  stubbed, since a headless session has no session manager
  (`@tag:widget-caffeine`, `@tag:session-inhibitor`).
- `t-20-app-windows.sh` — the app-windows widget against three REAL GTK windows
  of one application opened in the session: the widget tracks that application,
  counts its windows on the button, lists their titles under the configured
  limit with the remainder announced, keeps the window that had focus at the top
  (the popup's own grab has already taken the focus by then), aligns every title
  at the same x whether or not the row carries the focus mark, keeps the count
  badge from widening the button, and activates the window whose row is clicked
  (`@tag:widget-app-windows`).
- `t-21-menu-search.sh` — the gnome-menu search box against the session's real
  applications: typing finds an application by the name shown and by its
  untranslated name, the matches replace the category listing with no category
  marked selected, a query matching nothing says so, clearing the box or picking
  a category returns to browsing — and none of it changes the popup's size
  (`@tag:widget-gnome-menu`).
- `t-22-menu-actions.sh` — the gnome-menu row actions: a real right-click opens
  them inside the popup, only the favorites half that applies is listed, acting
  on it updates the Favorites category in the still-open menu (and back again),
  a click elsewhere dismisses the actions without launching anything, and
  "Edit Application…" leaves a user copy of the `.desktop` entry in the
  session's isolated `XDG_DATA_HOME` (`@tag:widget-gnome-menu`, `@tag:ux`).
- `t-23-vertical-strip.sh` — what the VERTICAL strip does to widgets, from
  three bugs seen there: the break-timer graph now gets the strip's full
  thickness (its side margin swaps with the orientation) instead of 12 of 20px
  with its daily bar clipped to a sliver, a tray icon takes at most 32px of the
  strip instead of 44, and a cloned quick-settings label turns with the strip
  instead of ellipsizing to a bare `…` — all of it reverting cleanly when the
  panel goes back to horizontal. The tray icon comes from a fake tray app
  ([`sni-item.py`](sni-item.py)) registered with ubuntu-appindicators, since a
  headless session has no tray applications (`@tag:widget-break-timer`,
  `@tag:widget-app-notifications`, `@tag:widget-ubuntu-system-status`).
- [`window-client.js`](window-client.js) — test client for `t-20`: opens one
  GTK window per title argument under a single application id, spawned from
  inside the shell so it reaches the session's compositor; it self-quits after
  two minutes.
- [`text-entry-client.js`](text-entry-client.js) — test client for `t-28`: a
  GTK window with a focused entry that writes its text to a file on every
  change, so a test reads back what reached the application; self-quits after
  two minutes.
- [`feature-debug.stub.sh`](feature-debug.stub.sh) — copy-paste boilerplate for
  throwaway feature-debug scripts (`local-*` copies are gitignored).
- [`png-stats.js`](png-stats.js) — PNG pixel statistics (screenshot smoke +
  local golden comparisons).
- `t-24-day-end-window.sh` — the end-of-day window (#45): the clock raises it,
  it does not expire the way a break message does, it takes neither focus nor
  input, it carries its answer from the first showing and never steps aside,
  only a chosen time puts it away, and a screen that is not the user's own holds
  it back without counting as an answer. With the daily counter past its limit
  too (gwp-344), answering the window raises no "limit reached" message, a limit
  message never inherits the window's split button, and the menu's *Start a new
  day* zeroes today.
- `t-25-version-status.sh` — the developer version-status widget: it locates the
  build stamp beside the extension (the `import.meta.url` path unit tests cannot
  reach), reports the running build, raises the relogin warning when a *newer*
  stamp appears on disk while still naming the build in memory, and clears the
  warning when the two agree again. The widget is off screen entirely while the
  two agree. The stamp is swapped and restored (`@tag:widget-version-status`).
- `t-26-ai-collector.sh` — the AI collector runs with no AI widget configured,
  the `ai-collector` setting stops and starts it live, and both AI widgets say
  the collector is off rather than drawing the empty picture a quiet hour draws
  (`@tag:ai-collector`).
- `t-27-lock-keeps-collector.sh` — across a screen lock (`unlock-dialog` session
  mode) the extension stays enabled, the panel is gone from the lock screen, the
  collector keeps listening, and on unlock the rebuilt panel views the same
  collector (`@tag:ai-collector`). The test driver declares `unlock-dialog` too,
  or its `Eval` would vanish with the lock.
- `t-28-screen-keyboard.sh` — the screen keyboard types into a focused GTK
  entry (started with `text-entry-client.js`) without taking its focus: Cyrillic
  letters, a one-shot capital, the script switch to Latin on the same keys,
  Backspace and Enter; the keyboard drags by its gaps and reopens with the same
  script and place (`@tag:widget-screen-keyboard`). 🚨 **Flaky**: the typed text
  comes back with stray letters of the other script ("љбб" for "абв", "đđ" for
  "ab") in roughly half the runs, and a different assertion fails each time, so
  the keymap the virtual device types through is not settled when the test
  starts typing. Independent of the panel's own code. Fix it in
  [`../../docs/roadmap/backlog.md`](../../docs/roadmap/backlog.md) before
  treating its red as a regression.

## Directories

- `t-37-preset-by-monitors.sh` — the preset chosen for a monitor set comes on
  with it, unknown monitors keep the preset and show the question mark, a manual
  choice survives the same set (`@tag:presets`, `@tag:widget-unknown-monitors`).
- `t-36-snap-monitor.sh` — on two monitors a snapped panel keeps to the one the
  user put it on (`@tag:presets`).
- `t-29-presets.sh` — presets in the handle menu: the list appears once a preset
  exists, switching restores each slot's widgets and snap position, and an edit
  made in a preset comes back with it (`@tag:presets`).
- `t-30-tile-migration.sh` — the removed tile's Permanent mode is carried over
  once into `main-panel = hide` on enable; other modes leave it alone.
- `t-31-idle-cost.sh` — what the panel may do while nothing happens: the
  agent-status pulse timer exists only while a dot pulses and steps the opacity
  rather than easing it, an unchanged state keeps its dot actor, and the
  break-timer tick has nothing to repaint right after a paint (gwp-231,
  [CPU cost](../../docs/testing/cpu-cost.md)).
- `t-32-top-bar-monitors-changed.sh` — with `main-panel = hide` the GNOME top
  bar stays hidden across a monitor change, a taller bar (another scale) and a
  stray visibility update; a visible bar keeps its place (`@tag:main-panel`).
- `t-33-late-tray-icon.sh` — app-notifications as a StatusNotifierItem host,
  against fake tray apps ([`sni-item.py`](sni-item.py)) registered with the
  real ubuntu-appindicators watcher, vertical and horizontal: themed and pixmap
  icons, an icon that arrives 1.5s late (`NewIcon`), a `Passive` item hidden, a
  `NeedsAttention` item on its attention icon, exactly one button per item, a
  vanished app's button gone, and left/middle/right click and scroll reaching
  the item as `Activate`/`SecondaryActivate`/`ContextMenu`/`Scroll` (gwp-627).
- `t-34-tray-after-unlock.sh` — with the top bar hidden (`main-panel = hide`),
  disabling and re-enabling ubuntu-appindicators (what a screen lock does)
  brings the tray icon back while the bar stays hidden, and the item's menu,
  built for its hidden top-bar indicator, opens beside our button and is handed
  back on close (gwp-627, `@tag:main-panel`).
- `t-35-break-timer-disposed-from-c.sh` — the break-timer actor disposed the way
  Clutter does it from C (session exit, or a destroyed parent), which never
  reaches a JS `destroy()` override: its one-second tick must stop all the same,
  with no "has been already disposed" in the shell log (gwp-344).
- `t-38-alert-mark.sh` — the panel's alert mark: it exists without being in the
  widget list, takes no space while nothing is wrong, shows the loudest alert
  standing with its facts on hover, survives a widget reload as the last child,
  and goes when its last cause is cleared (`@tag:alerts`, gwp-7). The alerts are
  published into the registry by hand — the one producer today writes into the
  user's own `~/.claude`, which this harness does not isolate.
- [`driver/`](driver/gwp-test-driver@gwp.test/extension.js) — test-only GNOME
  Shell extension exporting `org.gwp.TestDriver.Eval` on the test session bus
  (replaces the removed `org.gnome.Shell.Eval`). Never enable it in a real
  session.
