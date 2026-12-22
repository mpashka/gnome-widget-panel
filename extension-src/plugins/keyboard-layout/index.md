# keyboard-layout widget

`@tag:widget-keyboard-layout`

Shows the GNOME keyboard layout indicator inside the floating panel. Back to the
[plugins index](../index.md); the panel's design is in [object model](../../../docs/implementation/object-model.md) and [architecture](../../../docs/implementation/architecture.md).

- [`index.ts`](index.ts) — creates an `IndicatorsDrawer` filtered to the `keyboard` role and forces the indicator into the always-visible area.
