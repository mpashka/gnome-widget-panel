# app-notifications widget

`@tag:widget-app-notifications`

Back to [plugins index](../index.md).
The bare table of contents is [`index.md`](index.md).

## Purpose

Shows application AppIndicator/tray notification icons inside the floating
panel.

## Source files

- `index.ts` — creates an `IndicatorsDrawer` filtered to roles beginning with
  `appindicator`.

## Behavior notes

- Every cloned indicator is its own button (`#extBtn`), which is why this widget
  needs a spacing rule of its own in a vertical strip: the button's padding
  stacks on the icon's own and pushed neighbouring tray icons 44px apart, while
  the quick-settings icons in the same strip — all inside a single button — sit
  28px apart. `stylesheet.css` gives the vertical `#extBtn` a 20px icon (the
  strip's width) with 4px of button padding, so both icon strips keep the same
  rhythm. Pinned by [`t-23-vertical-strip.sh`](../../../tests/ui/index.md).
- An application's icon often arrives late: ubuntu-appindicators creates the
  icon actor empty and sets its `gicon` only after the app's D-Bus proxy answers
  and the icon loads. The drawer therefore copies every `St.Icon` child of an
  indicator whether or not it has a `gicon` yet, and the `gicon` binding fills
  the copy in. Copying only icons that already had one left an empty slot for
  every slow app — and, as apps re-register, eventually for all of them
  (gwp-627). A pixmap icon (Telemost) arrives as the actor's Clutter `content`
  and leaves `gicon` null, so the single copy binds both properties; copying
  such an icon once per property left an empty 24px icon under the real one.
  Pinned by [`t-33-late-tray-icon.sh`](../../../tests/ui/index.md).

## Related docs

- [Object model](../../../docs/implementation/object-model.md)
- [Architecture](../../../docs/implementation/architecture.md)
