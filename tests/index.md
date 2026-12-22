# Tests

Two test layers: the gi-free unit tests in this directory (`*.test.mjs`, run by
Node's own test runner) and the GNOME Shell suites in the subdirectories below.
Back to the [repository index](../index.md).

- [`README.md`](README.md) — the two layers, how to run each suite, the annotated list of unit tests and how to add one
- [`tooltipTemplate.test.mjs`](tooltipTemplate.test.mjs) — `renderTemplate`: token substitution, Pango-escaping, `\n` handling, unknown and empty tokens
- [`presets.test.mjs`](presets.test.mjs) — the gi-free preset operations: parsing, switching storing the slot being left, create/rename/remove
- [`widgetConfig.test.mjs`](widgetConfig.test.mjs) — widget config parse/serialize: schema validation, `enabled`/`options` normalization, errors, round-trip, the actor-reuse signature
- [`screenKeyboard.test.mjs`](screenKeyboard.test.mjs) — both Serbian alphabets, shared key positions, capitals, the `script` option, placement clamped to the screen
- [`colorUtils.test.mjs`](colorUtils.test.mjs) — `hexToRgb`/`toNumber`/`nowSeconds`: valid and invalid hex colours, numeric coercion and fallback, integer timestamp
- [`version.test.mjs`](version.test.mjs) — `RELEASE_CHANNEL`/`formatVersionLabel`: channel badge formatting, the stable and default channels, empty-version fallback
- [`buildStamp.test.mjs`](buildStamp.test.mjs) — validating the untrusted build stamp, stamps from older builds and from outside a checkout, the `commit[-dirty]` identity
- [`versionState.test.mjs`](versionState.test.mjs) — `evaluateVersionState`: the three verdicts, whether each one is on screen, the tooltip each one carries
- [`claudeStatusLine.test.mjs`](claudeStatusLine.test.mjs) — Claude status-line mapping of tokens, context and rate limits, and `UserPromptSubmit` → request-marker extraction
- [`statusLineText.test.mjs`](statusLineText.test.mjs) — `formatClaudeStatusLine`: the Codex-shaped line, remaining rate limits, omitted segments, the delivery lamp, the scope-free embedded source
- [`clockMarkup.test.mjs`](clockMarkup.test.mjs) — `hasMarkup`/`stripMarkup`: which times count as markup, the supported tag subset, salvaging a time Pango rejects
- [`breakTimerState.test.mjs`](breakTimerState.test.mjs) — the gi-free break-timer rules: counters and idle resets, the daily counter, reminders, silence, pauses, the end of the working day
- [`duration.test.mjs`](duration.test.mjs) — how a duration is counted down versus edited, the step ladder following the value, snapping to the step, the enforced range
- [`panelRotation.test.mjs`](panelRotation.test.mjs) — the drawing box a widget gets from its surface and the corners the left/right rotation maps that box onto
- [`props.test.mjs`](props.test.mjs) — `definedProps` drops `undefined`-valued keys from a GObject initializer and keeps `null` and other falsy values
- [`appWindowEntries.test.mjs`](appWindowEntries.test.mjs) — app-windows option defaults, window ordering with the focused one leading, the row limit and remainder, the tooltip fragments
- [`appSearch.test.mjs`](appSearch.test.mjs) — applications-menu search: text folding, the term list, translated and untranslated names, every word matching, ranking, the result cap
- [`hookScriptText.test.mjs`](hookScriptText.test.mjs) — both generated AI hooks: gjs module mode, the whole-line and segment shapes, payload delivery, the mute event hook
- [`statusLineSlot.test.mjs`](statusLineSlot.test.mjs) — `evaluateSlot`/`planSlotWrites`: every status-line slot state and which files each state may write
- [`slotAlert.test.mjs`](slotAlert.test.mjs) — `claudeSlotAlert`: the three slot states the panel refuses to write in say what was found and why Claude usage is missing, the rest say nothing
- [`alerts.test.mjs`](alerts.test.mjs) — `AlertRegistry`/`summarizeAlerts`: no alert means no mark, an error outranks a warning, a producer replaces its own alert, an unchanged verdict wakes no watcher
- [`hookStdin.test.mjs`](hookStdin.test.mjs) — `READ_STDIN_FN`: the generated Claude hook reads fd 0 as a Unix stream, not `/dev/stdin` which reads a socket empty
- [`clickModifiers.test.mjs`](clickModifiers.test.mjs) — `clickModifiers` strips lock modifiers and button masks so a plain click reads as 0, keeping Shift and Ctrl (issue #3)
- [`pulseOpacity.test.mjs`](pulseOpacity.test.mjs) — the attention-pulse opacity curve: full to dim and back, symmetry, monotonic steps, a hard blink, the opacity range
- [`sniPixmap.test.mjs`](sniPixmap.test.mjs) — the StatusNotifierItem helpers of app-notifications: watcher entries, the status-area role, which icon an item shows, the pixmap size and theme file picked, the tooltip
- [`packaging.test.mjs`](packaging.test.mjs) — what the built tree must look like for extensions.gnome.org: no documentation, no tooling comments, `LICENSE` present, only documented `metadata.json` keys, the standalone-GJS marker
- [`ui/`](ui/index.md) — headless GNOME Shell UI test harness, the regression tests (`t-*.sh`) and the feature-debug stub
- [`prefs/`](prefs/index.md) — the preferences process: builds and clicks through every widget's settings page
