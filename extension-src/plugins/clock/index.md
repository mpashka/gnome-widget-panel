# clock widget

A clock/date button that opens the standard GNOME date menu from the floating
panel; its label comes from a configurable strftime template that also carries
the Pango markup styling. Back to the [plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: the `format` option, the supported markup subset, the default plain weight and what each source file does.
- [`index.ts`](index.ts) — plugin entrypoint; passes `options` to the button.
- [`dateButton.ts`](dateButton.ts) — wraps the GNOME Shell `dateMenu`, renders the `format` label on a one-second timer and handles vertical-panel rotation.
- [`clockMarkup.ts`](clockMarkup.ts) — gi-free helpers (`hasMarkup`, `stripMarkup`) deciding whether a formatted time goes through Pango's markup parser.
- [`prefs.ts`](prefs.ts) — per-widget settings UI: an `Adw.EntryRow` editing `format`, the supported-markup hint and a live preview of the current time.
