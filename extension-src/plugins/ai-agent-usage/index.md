# ai-agent-usage widget

One compact token-usage graph for Codex, Claude Code and Gemini CLI, with usage and context-window
indicators; a view of the panel's AI collector that collects nothing itself. Back to the
[plugins index](../index.md).

- [`README.md`](README.md) — the data model and graph scaling, the vertical rotation, the tooltip template, the generated Claude hooks and who owns Claude's status line
- [`aiAgentUsageGraph.ts`](aiAgentUsageGraph.ts) — the graph itself: the sampled history, the request markers and the rendering, read from the collector's payloads
- [`claudeHook.ts`](claudeHook.ts) — file I/O for both generated Claude hooks: `installHook`, `installEventHooks`, their status checks and `isClaudeInstalled`
- [`claudeStatusLine.ts`](claudeStatusLine.ts) — gi-free normalization of Claude's two payloads into a per-provider sample and an `AgentRequest` marker
- [`helpers/`](helpers/) — the two out-of-process `.gjs` helpers that read Codex and Gemini CLI session logs and stream normalized JSON Lines
- [`hookScriptText.ts`](hookScriptText.ts) — gi-free text of both generated hook scripts, the status line in its whole-line and segment shapes
- [`hookStdin.ts`](hookStdin.ts) — the gi-free stdin-reading code injected verbatim into both hooks, reading the inherited fd 0 socket to EOF
- [`index.ts`](index.ts) — plugin entrypoint
- [`prefs.ts`](prefs.ts) — widget settings UI: per-provider graph colours, per-indicator show/hide and colour, width and update interval, tooltip and advanced options
- [`slotAlert.ts`](slotAlert.ts) — gi-free wording of the three slot states the panel refuses to write in, published as the `claude-status-line` alert
- [`statusLineSlot.ts`](statusLineSlot.ts) — gi-free decision of who holds Claude's `statusLine` slot and which files the panel may write in it
- [`statusLineText.ts`](statusLineText.ts) — gi-free renderer of the status line Claude shows, plus that function's own source embedded into the generated hook
