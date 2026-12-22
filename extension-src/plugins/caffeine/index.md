# caffeine widget

A toggle panel button that manually inhibits the screensaver and automatic
suspend, with a right-click menu of durations. Back to the
[plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: why it exists, the options, click and hover interactions, the shared session inhibitor and the D-Bus mechanism.
- [`index.ts`](index.ts) — plugin entrypoint; `CaffeineButton` owning the timed keep-awake, the right-click menu, the hover tooltip and the active/inactive state.
- [`prefs.ts`](prefs.ts) — per-widget settings UI: an icon-picker row for `icon`, an `Adw.EntryRow` for `text` and an `Adw.SwitchRow` for `inhibitSuspend`.
