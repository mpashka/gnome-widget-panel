# break-timer widget

Workrave-style micro, rest and daily activity-based rest reminders, each drawn
as a progress bar that can warn and then interrupt with a dimmed break screen.
Back to the [plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: activity tracking, the night that ends the working day, the day-end threshold, reminder stages, silence, persistence, rendering and the options.
- [`index.ts`](index.ts) — plugin entrypoint; passes widget `options` to the graph.
- [`breakTimerState.ts`](breakTimerState.ts) — gi-free rules: normalization, `advance()` with the night rule, silence, pause/resume, postpone/skip, `startNewDay()`, serialise/restore.
- [`breakTimerGraph.ts`](breakTimerGraph.ts) — `St.DrawingArea`: idle polling, the inhibitor poll, suppression checks, the right-click menu, persistence cadence, Cairo drawing and the tooltip.
- [`breakTimerReminder.ts`](breakTimerReminder.ts) — the chrome message (anchors, yield-once, dragging) and the modal break screen.
- [`breakTimerStore.ts`](breakTimerStore.ts) — async load/save of the counters and the boot id.
- [`prefs.ts`](prefs.ts) — widget settings UI: a subpage per timer, the daily-reset, warning-position and width rows, and the tooltip show-switch/template editor.
