# app-notifications widget

Application tray icons (StatusNotifierItem), read by the widget's own host. Back to the [plugins index](../index.md).

- [`README.md`](README.md) — the StatusNotifierItem host, what a button shows, clicks and the borrowed menu, the vertical spacing rule, lifecycle.
- [`index.ts`](index.ts) — plugin entrypoint: the widget and its per-item button.
- [`sniHost.ts`](sniHost.ts) — the host: watcher, items, property reads, calls to an item; no UI.
- [`sniIcon.ts`](sniIcon.ts) — an item's icon properties turned into a `GIcon`.
- [`sniPixmap.ts`](sniPixmap.ts) — gi-free helpers: watcher entries, icon choice, pixmap and theme file pick, tooltip text.
