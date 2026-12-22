# ai-agent-status widget

One aggregated dot for the most urgent state across every parallel Claude Code session — waiting for
you, idle or thinking — and a view of the panel's AI collector. Back to the
[plugins index](../index.md).

- [`README.md`](README.md) — the three states and their priority, the session state machine, the dot's design and pulse, the options, and where the events come from
- [`aiAgentStatus.ts`](aiAgentStatus.ts) — the widget: reads the collector's sessions, applies the expiry and staleness policy, draws the aggregated dot and its templated tooltip
- [`index.ts`](index.ts) — plugin entrypoint (`create(parent, options)`)
- [`prefs.ts`](prefs.ts) — widget settings UI: the expiry row, the three state colours, the pulse switch and the tooltip template editor with live preview
- [`pulse.ts`](pulse.ts) — the attention pulse's opacity curve as plain arithmetic, gi-free and unit tested
