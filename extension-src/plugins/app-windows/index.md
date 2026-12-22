# app-windows widget

A panel button that lists the windows of the application currently in focus by title, carrying that
application's own icon and its window count. Back to the [plugins index](../index.md).

- [`README.md`](README.md) — what the menu lists, focus and window tracking, row layout, ordering, the options and the tests
- [`appWindowEntries.ts`](appWindowEntries.ts) — gi-free rules: option parsing and clamping, ordering, limiting, row labels and the escaped tooltip fragments
- [`index.ts`](index.ts) — plugin entrypoint: the `St.Button`, focus tracking, the `PopupMenu` and window activation
- [`prefs.ts`](prefs.ts) — per-widget settings UI: application-icon switch, icon picker, text, count switch, order, limit, width, workspaces and tooltip template
