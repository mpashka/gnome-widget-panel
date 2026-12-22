# cpu-load-monitor widget

A compact CPU load graph whose colour follows the CPU temperature through a
configurable band table, with a user-editable hover tooltip. Back to the
[plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: the temperature bands, the tooltip template tokens, every option, vertical-panel rotation and the sampling lifecycle.
- [`index.ts`](index.ts) — plugin entrypoint; passes widget `options` to the graph.
- [`cpuGraph.ts`](cpuGraph.ts) — `St.DrawingArea` implementation; reads `/proc/stat`, detects the CPU temperature thermal zone and paints the graph.
- [`prefs.ts`](prefs.ts) — widget settings UI: the band temperatures and colours, graph width, update interval, and the tooltip switch and template editor with preview.
