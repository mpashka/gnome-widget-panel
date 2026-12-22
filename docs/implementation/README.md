# Implementation — how the panel is built inside

`@tag:mechanism`

How GNOME Widget Panel is built inside: the host that owns the floating panel,
the plugin registry that fills it, the runtime objects they create and the
settings plumbing behind them. The user-visible side of the same features is in
[`../specification/index.md`](../specification/index.md).

The bare table of contents is [`index.md`](index.md).

## Files

- [`architecture.md`](architecture.md) — host/plugin architecture, configuration
  as the source of truth and the plugin contract (`@tag:mechanism`).
- [`alerts.md`](alerts.md) — how the extension tells its user about its own
  failures: the registry every producer publishes into and the panel mark that
  draws them (`@tag:alerts`).
- [`ai-collector.md`](ai-collector.md) — the AI activity collector the extension
  owns: why it is not a widget's job, what it collects, its settings and its
  lifecycle (`@tag:ai-collector`).
- [`presets.md`](presets.md) — the `presets` key, why the live settings are the
  active preset, and the modules behind the handle menu and the Preset group
  (`@tag:presets`).
- [`object-model.md`](object-model.md) — runtime object map: which object owns
  which actor, signal and timer (`@tag:ui`).
- [`preferences.md`](preferences.md) — the widget-management preferences window,
  the per-widget settings mechanism, the icon picker and the About group
  (`@tag:ui`, `@tag:mechanism`).
- [`upstream.md`](upstream.md) — Floating Mini Panel origin and license
  obligations of the derived code.

## Related

- Per-widget implementation notes live next to the code, in
  [`../../extension-src/plugins/<id>/README.md`](../../extension-src/plugins/index.md).
- Build and install mechanics: [`../process/development.md`](../process/development.md).

Back to the [documentation index](../index.md).
