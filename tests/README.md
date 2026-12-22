# Tests index — the layers, the files and how to run them

`@tag:mechanism`

The bare table of contents is [`index.md`](index.md).

Two test layers:

- **Unit tests** (this directory, `*.test.mjs`) — the panel's **gi-free**
  pure-logic modules, run with Node's built-in test runner.
- **UI tests** ([`ui/`](ui/index.md)) — headless GNOME Shell regression tests
  and feature-debug tooling; see [`../docs/testing/ui-testing.md`](../docs/testing/ui-testing.md).

## Running

```bash
npm test           # unit: `npm run build` first, then `node --test tests/*.test.mjs`
npm run test:ui    # UI regression suite (needs a GNOME 50 host; ~2-3 min)
npm run test:prefs # every widget's settings page opens and survives clicking
```

Tests import the compiled output from `../extension/` (a build artifact), so the
`pretest` build step is required; `npm test` does it automatically.

## Files

- `tooltipTemplate.test.mjs` — `renderTemplate` from
  [`../extension-src/tooltipTemplate.ts`](../extension-src/tooltipTemplate.ts):
  token substitution, literal Pango-escaping, `\n` handling, unknown/empty tokens.
- `presets.test.mjs` — the gi-free preset operations in
  [`../extension-src/presets.ts`](../extension-src/presets.ts): parsing, switching
  stores the slot being left, create/rename/remove.
- `widgetConfig.test.mjs` — `parseWidgetConfig`/`serializeWidgetConfig`/
  `widgetInstanceKey` from
  [`../extension-src/widgetConfig.ts`](../extension-src/widgetConfig.ts): schema
  validation, `enabled`/`options` normalization, error cases, round-trip, and the
  instance signature the panel reuses widget actors by (option order is
  spelling, array order is meaning).
- `screenKeyboard.test.mjs` — the Serbian layouts and keyboard placement from
  [`../extension-src/plugins/screen-keyboard/`](../extension-src/plugins/screen-keyboard/index.md):
  both alphabets complete, shared key positions, capitals, the `script` option,
  above/below/side placement clamped to the screen (`@tag:widget-screen-keyboard`).
- `colorUtils.test.mjs` — `hexToRgb`/`toNumber`/`nowSeconds` from
  [`../extension-src/colorUtils.ts`](../extension-src/colorUtils.ts): valid and
  invalid hex colours, numeric coercion/fallback, integer timestamp.
- `version.test.mjs` — `RELEASE_CHANNEL`/`formatVersionLabel` from
  [`../extension-src/version.ts`](../extension-src/version.ts): channel badge
  formatting, stable (empty-channel) case, default channel, empty-version
  fallback (`@tag:versioning`).
- `buildStamp.test.mjs` — `parseBuildStamp`/`formatBuildId` from
  [`../extension-src/buildStamp.ts`](../extension-src/buildStamp.ts): validating
  the untrusted stamp file, stamps from older builds and from outside a
  checkout, and the `commit[-dirty]` identity the handle menu shows
  (`@tag:build-stamp`).
- `versionState.test.mjs` — `evaluateVersionState` from
  [`../extension-src/plugins/version-status/versionState.ts`](../extension-src/plugins/version-status/versionState.ts):
  the three verdicts (running the installed build, relogin pending, no stamp),
  whether each one is on screen, and the tooltip each one carries
  (`@tag:widget-version-status`).
- `claudeStatusLine.test.mjs` — `normalizeClaudeStatusLine`/`claudePromptRequest`
  from
  [`../extension-src/plugins/ai-agent-usage/claudeStatusLine.ts`](../extension-src/plugins/ai-agent-usage/claudeStatusLine.ts):
  token/context/rate-limit mapping (including the null-`current_usage` and
  missing-`rate_limits` cases) and `UserPromptSubmit` → request-marker
  extraction (`@tag:widget-ai-agent-usage`, issue #6).
- `statusLineText.test.mjs` — `formatClaudeStatusLine` from
  [`../extension-src/plugins/ai-agent-usage/statusLineText.ts`](../extension-src/plugins/ai-agent-usage/statusLineText.ts):
  the Codex-shaped line (model, `~`-abbreviated directory, context, both
  windows), rate limits shown as remaining, omitted rather than zeroed segments,
  the delivery lamp, and that `FORMAT_STATUS_LINE_FN` — the source embedded into
  the generated hook — still runs with no module scope around it
  (`@tag:widget-ai-agent-usage`).
- `clockMarkup.test.mjs` — `hasMarkup`/`stripMarkup` from
  [`../extension-src/plugins/clock/clockMarkup.ts`](../extension-src/plugins/clock/clockMarkup.ts):
  which formatted times count as markup (a literal `&` or `<` does not), which
  tags belong to the supported subset, and salvaging the time from markup Pango
  rejects (`@tag:widget-clock`).
- `breakTimerState.test.mjs` — the gi-free break-timer rules from
  [`../extension-src/plugins/break-timer/breakTimerState.ts`](../extension-src/plugins/break-timer/breakTimerState.ts):
  defaults and normalization, activity accumulation, idle-based resets (a longer
  break resets the shorter timers), the daily counter's boot and night rules
  (including a night of idle stretches broken by brief touches, and a burst of
  real work that restarts the count, a day of input every 5 min that never
  resets, a suspend, a stray touch after a 23:00 reset that must not start the
  day, a real night touch restarting the four hours, the held touch
  across a rebuild, the next-date anchor of a late new day, the reported reset reason),
  *Start a new day*, the withdrawn window once the day is no longer over, the evening's single
  window (past the limit, postponing it raises no limit message and it returns
  by the wall clock), the stored day start and postponement (round-trip and an
  old store file),
  the reminder state machine (warning → break screen → reset, suppressed →
  message + retry), postpone/skip, the silence rules (a manual pause or a
  session inhibitor stops the reminders while the counters keep running, and the
  owed break arrives the moment the silence ends), the pause fraction the paused
  widget draws (including the full bar a pre-`pausedFrom` state file gets), the
  configurable pause lengths, the end-of-the-working-day threshold (when the day
  is over, the bar filling from the first activity of the day, the reminder it
  raises with hours left on the counter, and a new day clearing the old start),
  and what a restart restores (`@tag:widget-break-timer`).
- `duration.test.mjs` — `formatDuration`/`formatClock`/`durationStep`/
  `stepDuration` from
  [`../extension-src/duration.ts`](../extension-src/duration.ts): how a duration
  is counted down (`M:SS`, `H:MM:SS`) versus how it is *edited* (`30 s`,
  `45 min`, `1:30`), the step ladder that follows the value, snapping to a
  multiple of the current step, and the range being enforced
  (`@tag:prefs-duration`).
- `panelRotation.test.mjs` — the gi-free panel-widget geometry from
  [`../extension-src/panelRotation.ts`](../extension-src/panelRotation.ts): the
  drawing box a widget gets for a surface (taken from the **surface**, not from
  the size it asked for — the regression that clipped the break timer's daily
  bar to one pixel in a vertical strip) and the corners the left/right rotation
  maps that box onto (`@tag:ui`).
- `sniPixmap.test.mjs` — the gi-free StatusNotifierItem helpers of the
  app-notifications widget, from
  [`../extension-src/plugins/app-notifications/sniPixmap.ts`](../extension-src/plugins/app-notifications/sniPixmap.ts):
  reading the watcher's item entries in all three forms, the top-bar status-area
  role, which icon an item shows (name before pixmap, the attention icon while
  `NeedsAttention`), the pixmap size and the theme file picked for a size, and
  the tooltip text (`@tag:widget-app-notifications`).
- `props.test.mjs` — `definedProps` from
  [`../extension-src/props.ts`](../extension-src/props.ts): drops `undefined`-valued
  keys from a GObject initializer (regression for the cpu-load-monitor settings
  page failing to open on `tooltip_text: undefined`), keeps `null`/falsy values.
- `appWindowEntries.test.mjs` — the gi-free app-windows rules from
  [`../extension-src/plugins/app-windows/appWindowEntries.ts`](../extension-src/plugins/app-windows/appWindowEntries.ts):
  option defaults, clamping and lenient parsing, most-recently-used vs title
  order with the focused window always leading (and never dropped by the limit),
  title collapsing/`Untitled window`, the row limit and its "N more" remainder,
  the other-workspaces filter, and the tooltip fragments (singular/plural count,
  the empty-state wording and the Pango escaping that stops a window title from
  injecting markup) (`@tag:widget-app-windows`).
- `appSearch.test.mjs` — the gi-free applications-menu search rules from
  [`../extension-src/plugins/gnome-menu/appSearch.ts`](../extension-src/plugins/gnome-menu/appSearch.ts):
  text folding (case, accents, `ё`), the term list built from an application's
  names, finding an application by its translated **and** untranslated name (plus
  executable and desktop id), every query word having to match in any order, the
  ranking (shown name over keyword, prefix over substring, alphabetical ties) and
  the result cap (`@tag:widget-gnome-menu`).
- `hookScriptText.test.mjs` — `hookScriptText`/`eventHookScriptText` from
  [`../extension-src/plugins/ai-agent-usage/hookScriptText.ts`](../extension-src/plugins/ai-agent-usage/hookScriptText.ts):
  both hooks ask for gjs module mode, owning the slot renders the whole line, the
  segment shape prints the lamp and nothing else, both shapes still deliver the
  payload, and the event hook stays mute.
- `statusLineSlot.test.mjs` — `evaluateSlot`/`planSlotWrites` from
  [`../extension-src/plugins/ai-agent-usage/statusLineSlot.ts`](../extension-src/plugins/ai-agent-usage/statusLineSlot.ts):
  every slot state (free, ours however the path is spelled, a dispatcher found
  by naming the segment directory, somebody else's command, a directory nothing
  runs, settings that are not a JSON object), and which files each state may
  write — including that a foreign status line survives the install decision
  untouched.
- `slotAlert.test.mjs` — `claudeSlotAlert` from
  [`../extension-src/plugins/ai-agent-usage/slotAlert.ts`](../extension-src/plugins/ai-agent-usage/slotAlert.ts):
  the three states the panel refuses to write in each say what was found, what it
  would have run instead and why Claude usage is missing; the states it handles
  by itself say nothing at all.
- `alerts.test.mjs` — `AlertRegistry`/`summarizeAlerts` from
  [`../extension-src/alerts.ts`](../extension-src/alerts.ts): no alert means no
  mark on the panel, an error outranks a warning, a producer replaces its own
  alert instead of adding a second one, and re-publishing an unchanged verdict
  wakes no watcher.
- `hookStdin.test.mjs` — `READ_STDIN_FN` from
  [`../extension-src/plugins/ai-agent-usage/hookStdin.ts`](../extension-src/plugins/ai-agent-usage/hookStdin.ts):
  the generated Claude hook reads fd 0 as a Unix stream (Claude passes hook input
  on a socket), not `file_get_contents('/dev/stdin')` which reads a socket empty.

## Directories

- [`ui/`](ui/index.md) — headless GNOME Shell UI test harness, regression tests
  (`t-*.sh`) and the feature-debug stub.
- [`prefs/`](prefs/index.md) — the preferences process: builds and clicks
  through every widget's settings page, catching the `undefined`-in-initializer
  class that makes a settings button silently do nothing.

- `packaging.test.mjs` — the shipped tree against the EGO review guidelines
  ([`../docs/process/ego-best-practices.md`](../docs/process/ego-best-practices.md)):
  no `*.md` in the build, no `// @tag:`/`// @ts-nocheck` in the generated
  JavaScript, `LICENSE` beside the code that cites it, only documented keys in
  `metadata.json`, and the `#!@GJS@ -m` marker on the standalone helpers. These
  are build invariants, not logic — a reviewer finding them again costs weeks in
  the review queue, so they fail here instead.

## Adding tests

Prefer extracting pure logic into a gi-free module (like `tooltipTemplate.ts` and
`widgetConfig.ts`) and testing it here, rather than trying to load Shell-only
code. Back to [repository index](../index.md) and [`../AGENTS.md`](../AGENTS.md).
