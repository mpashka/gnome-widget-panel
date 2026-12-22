# favorites widget

A panel button that opens a "Places" popup menu over Home, the existing XDG
user directories and the GTK bookmarks, opening each entry in the default file
manager. Back to the [plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: the menu entries and their sources, the popup menu's lifecycle, the `icon` and `text` options and the source files.
- [`index.ts`](index.ts) — plugin entrypoint; builds the `St.Button`, its `PopupMenu` and the place entries; opens each location on activation.
- [`prefs.ts`](prefs.ts) — per-widget settings UI: an icon-picker row for `icon` and an `Adw.EntryRow` for `text`.
