# launch widget

A panel button that launches a configured command line when clicked,
multi-instance so a whole row of custom launchers can be built; not in the
default config. Back to the [plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: what a click spawns, why the widget is multi-instance, and the `command`, `icon` and `text` options.
- [`index.ts`](index.ts) — plugin entrypoint; builds the `St.Button` and spawns the command on click.
- [`prefs.ts`](prefs.ts) — per-widget settings UI: an icon-picker row for `icon`, a "Command" `Adw.EntryRow` and a "Label" `Adw.EntryRow`.
