# ubuntu-system-status widget

Shows the standard Ubuntu/GNOME quick settings indicators — network, volume,
battery and related system state — inside the floating panel. Back to the
[plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: which indicators are cloned, why text indicators are drawn instead of labelled, and why the clones are destroyed on a rebuild.
- [`index.ts`](index.ts) — plugin entrypoint.
- [`quickButton.ts`](quickButton.ts) — wraps GNOME Shell `quickSettings`, clones visible indicators and redirects menu source actor while mapped.
