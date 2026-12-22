# Implementation

How GNOME Widget Panel is built inside: the host that owns the floating panel, the plugin
registry that fills it, the runtime objects and the settings plumbing behind them.
Parent: [documentation](../index.md).

- [`README.md`](README.md) — what this category covers, the full annotated file list and where per-widget implementation notes live
- [`architecture.md`](architecture.md) — host/plugin architecture, configuration as the source of truth and the plugin contract
- [`alerts.md`](alerts.md) — how the extension tells its user about its own failures: the registry producers publish into and the panel mark that draws them
- [`ai-collector.md`](ai-collector.md) — the AI activity collector the extension owns: what it collects, its settings and its lifecycle
- [`presets.md`](presets.md) — the `presets` key, the live settings as the active preset, and the modules behind the handle menu and the Preset group
- [`object-model.md`](object-model.md) — runtime object map: which object owns which actor, signal and timer
- [`preferences.md`](preferences.md) — the widget-management preferences window, the per-widget settings mechanism, the icon picker and the About group
- [`upstream.md`](upstream.md) — Floating Mini Panel origin and license obligations of the derived code
