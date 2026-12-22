# tests/ui — headless GNOME Shell UI tests

The harness and the `t-*.sh` regression tests that run the panel inside an
isolated headless GNOME Shell session (`npm run test:ui`). Back to
[tests](../index.md); the concept and how-to live in [`README.md`](README.md).

- [`README.md`](README.md) — what the harness is, the annotated test list, the flaky tests and the link to the UI-testing concept page
- [`run.sh`](run.sh) — regression runner (`npm run test:ui`): builds, then runs every `t-*.sh` in its own isolated headless shell session
- [`lib.sh`](lib.sh) — harness library: session bootstrap, shell JS evaluation, polling waits, GSettings helpers, pointer clicks and drags, screenshots, assertions
- [`cpu-bench.sh`](cpu-bench.sh) — CPU measuring stand, not a regression test: boots one scenario and prints what that shell's own process cost over a window
- [`feature-debug.stub.sh`](feature-debug.stub.sh) — copy-paste boilerplate for throwaway feature-debug scripts (`local-*` copies are gitignored)
- [`png-stats.js`](png-stats.js) — PNG pixel statistics (screenshot smoke plus local golden comparisons)
- [`window-client.js`](window-client.js) — test client for `t-20`: opens one GTK window per title argument under a single application id; self-quits after two minutes
- [`sni-item.py`](sni-item.py) — fake tray app for `t-23`, `t-33`, `t-34`: one StatusNotifierItem, themed or pixmap, optionally late, changing status, logging calls, serving a menu
- [`text-entry-client.js`](text-entry-client.js) — test client for `t-28`: a GTK window with a focused entry that writes its text to a file on every change
- [`t-01-panel-loads.sh`](t-01-panel-loads.sh) — panel loads, widgets in config order, no JS errors
- [`t-02-orientation-live.sh`](t-02-orientation-live.sh) — `orientation` applies live, graphs rotate, the standing strip is as thick as the lying one is tall
- [`t-03-content-padding-live.sh`](t-03-content-padding-live.sh) — `content-padding` applies and clears live
- [`t-04-position-preset.sh`](t-04-position-preset.sh) — `aligned` snap positions snap the panel
- [`t-05-config-live-reload.sh`](t-05-config-live-reload.sh) — `widgets` edits live-reload: an unchanged widget keeps its actor, reordering moves actors, broken config is ignored
- [`t-06-gnome-action-click.sh`](t-06-gnome-action-click.sh) — a virtual-pointer click opens the overview
- [`t-07-screenshot-smoke.sh`](t-07-screenshot-smoke.sh) — the stage renders and captures to a non-uniform PNG
- [`t-08-all-widgets.sh`](t-08-all-widgets.sh) — every registered widget loads in one panel, no JS errors
- [`t-09-live-reload-ai-widgets.sh`](t-09-live-reload-ai-widgets.sh) — the AI collector survives a config reload and outlives every AI widget, keeping what it collected meanwhile
- [`t-10-right-click-menu.sh`](t-10-right-click-menu.sh) — the menu header names the running build; a slightly long right-click on the handle still opens its menu, a genuine long press does nothing (issue #3)
- [`t-11-drag-starts-immediately.sh`](t-11-drag-starts-immediately.sh) — dragging the handle starts on the first pointer movement, not after the `LONGPRESS_MS` timer
- [`t-13-disable-enable-no-crash.sh`](t-13-disable-enable-no-crash.sh) — disabling and re-enabling the extension does not throw and the panel returns (issue #7)
- [`t-14-agent-status-merge.sh`](t-14-agent-status-merge.sh) — ai-agent-status collapses sessions into the most-urgent dot, statusline activity never demotes `waiting`, the placeholder returns
- [`t-15-collapse.sh`](t-15-collapse.sh) — the Collapse/Expand menu item: only the handle stays, its menu still opens, the `collapsed` key persists, a live reload keeps it collapsed
- [`t-16-clock-markup.sh`](t-16-clock-markup.sh) — the clock's markup subset: plain by default, bold widens the size request, a colour span is accepted, invalid markup falls back
- [`t-17-menu-size-stable.sh`](t-17-menu-size-stable.sh) — the gnome-menu popup asks for the same size for every category and fits the monitor work area
- [`t-18-break-timer-reminders.sh`](t-18-break-timer-reminders.sh) — the break warning and modal break screen, postpone/skip, inhibitor and pause silence, the end of the working day (🚨 flaky at `:45`)
- [`t-19-caffeine-duration.sh`](t-19-caffeine-duration.sh) — caffeine's timed keep-awake: the duration menu, the deadline and auto-off timer, turning it off clearing both
- [`t-20-app-windows.sh`](t-20-app-windows.sh) — the app-windows widget against three real GTK windows: the count badge, the title list and remainder, the focused row first, click activates
- [`t-21-menu-search.sh`](t-21-menu-search.sh) — the gnome-menu search box against real applications: shown and untranslated names, no match, clearing back to browsing, stable size
- [`t-22-menu-actions.sh`](t-22-menu-actions.sh) — the gnome-menu row actions: right-click inside the popup, the favorites half that applies, dismissal, "Edit Application…"
- [`t-23-vertical-strip.sh`](t-23-vertical-strip.sh) — the vertical strip's three bugs: the break-timer graph's full thickness, a tray icon's height, a turned quick-settings label
- [`t-24-day-end-window.sh`](t-24-day-end-window.sh) — the end-of-day window (#45): the clock raises it, it never steps aside, only a chosen time puts it away, *Start a new day* zeroes today
- [`t-25-version-status.sh`](t-25-version-status.sh) — the version-status widget locates the build stamp beside the extension, raises and clears the relogin warning, hides when the two agree
- [`t-26-ai-collector.sh`](t-26-ai-collector.sh) — the collector runs with no AI widget configured, the `ai-collector` setting stops and starts it live, both widgets say when it is off
- [`t-27-lock-keeps-collector.sh`](t-27-lock-keeps-collector.sh) — across a screen lock the extension stays enabled, the panel leaves the lock screen, and the rebuilt panel views the same collector
- [`t-28-screen-keyboard.sh`](t-28-screen-keyboard.sh) — the screen keyboard types into a focused GTK entry without taking focus, drags and reopens in place (🚨 flaky: stray letters)
- [`t-29-presets.sh`](t-29-presets.sh) — presets in the handle menu: the list appears once a preset exists, switching restores widgets and snap position, an edit comes back
- [`t-30-tile-migration.sh`](t-30-tile-migration.sh) — the removed tile's Permanent mode is carried over once into `main-panel = hide`; other modes are left alone
- [`t-31-idle-cost.sh`](t-31-idle-cost.sh) — what the panel may do while nothing happens: the pulse timer's lifetime and stepped opacity, kept dot actors, no needless repaint (gwp-231)
- [`t-32-top-bar-monitors-changed.sh`](t-32-top-bar-monitors-changed.sh) — with `main-panel = hide` the top bar stays hidden across a monitor change, another scale and a stray update
- [`t-33-late-tray-icon.sh`](t-33-late-tray-icon.sh) — the StatusNotifierItem host: themed, pixmap and late icons, Passive hidden, NeedsAttention, one button per item, clicks and scroll reach the item, vertical and horizontal (gwp-627)
- [`t-34-tray-after-unlock.sh`](t-34-tray-after-unlock.sh) — with the top bar hidden, the tray icon survives ubuntu-appindicators being re-enabled (a screen unlock), and the item's menu opens beside our button (gwp-627)
- [`t-35-break-timer-disposed-from-c.sh`](t-35-break-timer-disposed-from-c.sh) — the break-timer actor disposed the way Clutter does it from C stops its tick with no disposed-object warning (gwp-344)
- [`t-36-snap-monitor.sh`](t-36-snap-monitor.sh) — on two monitors a snapped panel keeps to the monitor the user put it on, across a reload and a monitor change
- [`t-37-preset-by-monitors.sh`](t-37-preset-by-monitors.sh) — the preset chosen for a monitor set comes on with it, unknown monitors keep the preset and show the question mark
- [`t-38-alert-mark.sh`](t-38-alert-mark.sh) — the panel's alert mark: absent from the widget list, no space while all is well, the loudest alert on hover, gone when its cause is cleared
- [`driver/`](driver/gwp-test-driver@gwp.test/extension.js) — test-only Shell extension exporting `org.gwp.TestDriver.Eval` on the test session bus; never enable it in a real session
