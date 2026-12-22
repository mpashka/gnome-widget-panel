# printscreen widget

A panel button that opens the GNOME interactive screenshot UI, the same overlay
the PrintScreen key shows; disabled by default in the bundled `widgets.json`.
Back to the [plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: the screenshot UI it opens, the try/catch around the call, why it is off by default, and the `icon` and `text` options.
- [`index.ts`](index.ts) — plugin entrypoint; builds the `St.Button` and opens the screenshot UI on click.
- [`prefs.ts`](prefs.ts) — per-widget settings UI: an icon-picker row for `icon` and an `Adw.EntryRow` for `text`.
