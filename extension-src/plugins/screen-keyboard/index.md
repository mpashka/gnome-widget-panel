# screen-keyboard widget

A panel button that opens a floating on-screen keyboard with the Serbian
Cyrillic and Latin letters, typing into the focused application without a
Serbian input source. Back to the [plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: why GNOME's own OSK does not fit, the key layout, how text reaches the application, the options, the UX departure and the tests.
- [`index.ts`](index.ts) — the panel button, the floating keyboard and `TextSender`.
- [`layouts.ts`](layouts.ts) — gi-free letter rows of both scripts, capitals and the `script` option parser.
- [`placement.ts`](placement.ts) — gi-free placement of the keyboard next to the button.
- [`prefs.ts`](prefs.ts) — settings page: icon, text, script when first opened.
