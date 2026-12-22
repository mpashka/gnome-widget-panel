# "Nothing appears for Claude Code"

`@tag:use-case` `@tag:widget-ai-agent-usage` `@tag:widget-ai-agent-status`

Back to [AI agents](index.md) · [use cases](../index.md).

**Goal.** Codex usage shows up by itself, but the Claude Code half of the graph
(or the status dot) stays empty, and I do not want to hand-edit a JSON config to
fix it.

## Steps

1. [S5](../steps.md#s5) — open the widget's own settings
   ([P5](../steps.md#p5)).
2. Press **Configure**. It installs the hook Claude Code needs and points
   Claude's own configuration at it.
3. Start (or restart) a Claude Code session. Data appears as that session
   reports it.

**Cost.** Two clicks and one press — the widget does the file editing, because
telling you which file to edit would be one more step *and* a research task.

## Variants

- **Why is a hook needed at all?** Claude Code reports its usage through a
  status-line hook, so the widget provides one and listens locally. Codex needs
  no setup: it writes session files the panel reads directly.
- **It worked, then stopped.** Press **Configure** again — that repairs the hook
  — or restart GNOME Shell, which also repairs it.
- **A green ⚠ appeared at the end of my Claude status line.** AI collection is
  switched on, the hook has data for it, and nothing accepted it: the extension
  was disabled or crashed, or GNOME Shell restarted without it. A screen lock is
  not a cause — collection keeps running behind it. **Nothing is broken and
  nothing needs fixing** — that is what the green says; only the panel's numbers
  are missing while it shows. A red ⚠ in that line belongs to something else and
  does mean "fix me". To clear the green one: press **Configure**, or
  restart GNOME Shell. Switching AI collection off clears it
  too — with collection off the hook neither sends nor reports.
- **Two widgets, one hook each.** The usage graph and the status dot each have
  their own **Configure** button for their own hook; connecting one does not
  connect the other.
- **I use a custom status line already.** The panel does not replace a
  `statusLine` it did not write: your line stays as it is. The graph then gets
  no Claude usage, because that arrives through the status line — and the panel
  **says so**: an amber ⚠ appears at the end of the panel naming the command it
  found, the hook it would have run instead, and that it changed nothing. It
  goes away by itself once the slot stops being somebody else's. To hand the
  line to the panel, remove your `statusLine` setting and restart GNOME Shell;
  to keep your line *and* the panel's data, run a dispatcher that composes the
  line from `~/.claude/status_line.d/` — the panel drops its segment there.
- **The ⚠ says the segment directory is read by nobody.**
  `~/.claude/status_line.d/` exists but nothing in the status line runs it — an
  abandoned experiment, or a dispatcher that was uninstalled. The panel does not
  drop a segment nobody would read, and reports that instead of claiming
  success. Remove the directory, or run a dispatcher again.
- **What the panel's own line shows.** When the panel holds the slot, its hook
  prints the whole line — model, place, task, context percentage and both usage
  windows — built from Claude's own data, not from anything this extension is
  doing, so it keeps working when the panel is closed, the widget is off or
  GNOME Shell is restarting.
- **The line names a directory; I want it to name what I am working on.** Write
  `~/.claude/statusline/<session_id>.json` holding `{"place": "…", "task": "…"}`
  from whatever already knows (a task dispatcher, a shell hook, a wrapper script)
  and the line shows those two instead. No file, an unreadable one and a broken
  one mean the same thing: no task, and the place falls back to the last
  component of the working directory.
- **Which providers can appear at all?** Claude Code, Codex and Gemini CLI, each
  with its own switch and colour in the settings
  ([`../configure/tune-widget.md`](../configure/tune-widget.md)).

## Result

The widget starts receiving that provider's data locally, with nothing sent off
the machine. The wiring [survives a restart](../steps.md#r2); what it collects
does not — the graph starts empty and fills as you work.
