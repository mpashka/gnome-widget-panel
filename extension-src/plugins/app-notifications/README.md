# app-notifications widget

`@tag:widget-app-notifications`

Back to [plugins index](../index.md).
The bare table of contents is [`index.md`](index.md).

## Purpose

Shows the tray icons of running applications (StatusNotifierItem, the
protocol behind "AppIndicator") inside the floating panel, one button per
application.

## How it gets the icons: its own StatusNotifierItem host

Applications publish a tray icon as a `org.kde.StatusNotifierItem` object on
the session bus and register it with the `org.kde.StatusNotifierWatcher`. Any
number of **hosts** may read the watcher's list and draw the items. The widget
is such a host (`sniHost.ts`); it does not copy anything from the GNOME top bar.

- **The watcher is ubuntu-appindicators** (it owns
  `org.kde.StatusNotifierWatcher`). Without it there is no item list and the
  widget shows nothing — no error: no watcher means no tray on this desktop.
  When the watcher goes away (ubuntu-appindicators disabled, e.g. by a screen
  lock) every button goes with it; when it comes back the widget reads
  `RegisteredStatusNotifierItems` again and follows
  `StatusNotifierItemRegistered` / `…Unregistered`.
- **Per item:** an async `GetAll` of its properties, repeated on every signal
  the item sends (`NewIcon`, `NewAttentionIcon`, `NewStatus`, `NewToolTip`, …:
  SNI has no `PropertiesChanged`). A burst of signals costs one read in flight
  plus one after it.
- **Watcher entries** come in three forms, all read by `parseItemEntry`
  (`sniPixmap.ts`): `<busName>@<objectPath>` (ubuntu-appindicators, item
  registered by path), a bare service name (registered by name, default path
  `/StatusNotifierItem`) and the spec's `<busName>/<objectPath>`.

Why not clone the top bar any more (gwp-627): ubuntu-appindicators loads an
icon's image only while its top-bar actor is mapped. With `main-panel = hide`
the top bar is `hide()`-den, so every app that re-registered — all of them
after a screen unlock — stayed without an image, in the bar and in the copy.
The top bar is left exactly as `main-panel` puts it.

## What a button shows

- **Icon** (`sniIcon.ts`, choice in `chooseIcon`): `IconName` before
  `IconPixmap`, as the spec orders them; while `Status` is `NeedsAttention`, the
  attention icon (`AttentionIconName`, else `AttentionIconPixmap`) when the item
  has one.
  - An absolute `IconName` is a file. With an `IconThemePath`, the file is
    looked for there asynchronously: first `<path>/<name>.svg|.png` (Electron,
    libappindicator file icons), then a bounded walk of the directory (theme
    layout `hicolor/22x22/apps/…`; at most 4 levels and 200 directories),
    choosing by `pickThemedIconFile`. Not found → the name in the user's icon
    theme.
  - A pixmap: the smallest one at least 24px × scale factor, else the largest
    (`pickPixmap`). The bytes are ARGB32 in network order, which is Cogl's
    `ARGB_8888` as is, so they go to an `St.ImageContent` without conversion
    (as ubuntu-appindicators does). A pixmap shorter than width × height × 4
    is dropped.
  - No icon at all → `image-missing`.
- **Hidden** while `Status` is `Passive`; the button stays in place, so the
  item keeps its position when it becomes active again.
- **Tooltip** (and the button's accessible name): the `ToolTip` title and body,
  else `Title` (`tooltipText`; markup in the body is dropped).

## Clicks

| Gesture | Call to the item |
|---|---|
| Left click | `ProvideXdgActivationToken` (so the app may raise its window on Wayland; skipped after an `UnknownMethod`), then `Activate(x, y)`. An `ItemIsMenu` item, or one answering `UnknownMethod`, opens its menu instead. |
| Middle click | `SecondaryActivate(x, y)` |
| Scroll | `Scroll(delta, "vertical" \| "horizontal")`, whole steps of the smooth deltas |
| Right click | the item's menu, else `ContextMenu(x, y)` |

`x, y` are the button's centre on the stage.

**The menu is borrowed.** ubuntu-appindicators builds a `PopupMenu` from the
item's `com.canonical.dbusmenu` for its top-bar indicator
(`Main.panel.statusArea['appindicator-<entry>']`, its `util.js indicatorId`).
The widget lends that menu to its button while it is open: `sourceActor`
becomes the button and the arrow side LEFT in a vertical panel (TOP in a
horizontal one; the BoxPointer flips it when there is no room), and both are
handed back after the menu has closed (`menu-closed`, so the closing animation
does not jump) or when the button is destroyed. This works with the top bar
hidden. No such indicator, or an empty menu → `ContextMenu(x, y)`, and the app
shows its own menu. The role name is the one ubuntu-appindicators convention
the widget relies on, and only for this. Writing our own dbusmenu client would
make the widget independent of it; not done yet.

## Layout

The widget is an `St.BoxLayout` that turns with the panel
(`setPanelLayout({vertical})`). Every item is its own button (`#extBtn`),
which is why this widget needs a spacing rule of its own in a vertical strip:
the button's padding stacks on the icon's own and pushed neighbouring tray
icons 44px apart, while the quick-settings icons in the same strip — all inside
a single button — sit 28px apart. `stylesheet.css` gives the vertical `#extBtn`
a 20px icon (the strip's width) with 4px of button padding, so both icon strips
keep the same rhythm. Pinned by
[`t-23-vertical-strip.sh`](../../../tests/ui/index.md).

## Lifecycle

Everything is released from the actors' `destroy` **signal** (a disposal from
C never reaches a JS `destroy()`): the widget drops the host — the watcher
name watch, the watcher signal subscription, every item's signal subscription
and the cancellable of every D-Bus call in flight — and each button cancels its
icon load, closes and hands back a borrowed menu and destroys its tooltip in
`Main.uiGroup`.

## Source files

- `index.ts` — the widget and its per-item button: icon, tooltip, clicks,
  menu borrowing.
- `sniHost.ts` — the StatusNotifierItem host: watcher, items, property reads,
  calls to the item. No UI.
- `sniIcon.ts` — item properties → `GIcon` (themed, file, pixmap).
- `sniPixmap.ts` — the gi-free part (entries, icon choice, pixmap and theme
  file pick, tooltip), unit-tested by
  [`tests/sniPixmap.test.mjs`](../../../tests/index.md).

Tests: [`t-33-late-tray-icon.sh`](../../../tests/ui/index.md) (icons, statuses,
one button per item, clicks) and
[`t-34-tray-after-unlock.sh`](../../../tests/ui/index.md) (top bar hidden,
watcher re-enabled, borrowed menu), both with the fake tray app
[`sni-item.py`](../../../tests/ui/sni-item.py).

## Related docs

- [Object model](../../../docs/implementation/object-model.md)
- [Architecture](../../../docs/implementation/architecture.md)
