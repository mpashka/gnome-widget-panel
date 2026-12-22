# gnome-menu widget

A panel button that opens a categorized applications menu: a search box above a
column of categories and a column of the selected category's applications,
instead of the GNOME app grid. Back to the [plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: the categories, search over translated and untranslated names, the fixed popup size, the row actions, the rebuilds and the options.
- [`index.ts`](index.ts) — plugin entrypoint; builds the menu-owning `St.Button`, enumerates and categorizes installed apps, runs the search box and the row actions, launches apps on click.
- [`appSearch.ts`](appSearch.ts) — gi-free search rules: text folding, the term list built from an application's names, and the ranked matching called on every keystroke.
- [`prefs.ts`](prefs.ts) — per-widget settings UI: an icon-picker row for `icon` and an `Adw.EntryRow` for `text`.
