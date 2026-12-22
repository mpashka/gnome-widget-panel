# TODO

Project backlog and the definition of the next architectural work. Keep this
list current when implementing or discovering stable contracts.

## Type stable contracts

- [x] Define and runtime-validate the widget configuration schema, including
  plugin IDs, enabled state, ordering and typed plugin options
  (`contracts.ts` + `configStore.ts`).
- [x] Define the plugin registry/module contract and the
  `create(parent, options)` lifecycle API (`contracts.ts` +
  `plugins/registry.ts`); `pluginManager.ts` stays `// @ts-nocheck` for now.
- [ ] Define shared host/plugin context, parent actor and returned
  actor/disposable handles.
- [ ] Define AI provider identifiers, normalized usage state, timestamps,
  freshness rules, context-window usage and server-limit usage.
- [ ] Store and type histories separately per provider; define the merge result
  with provider identity retained on every displayed sample.
- [ ] Define configurable provider-color types and validated defaults.
- [ ] Define and validate the Codex helper JSON Lines protocol.
- [x] Define and validate the Claude `statusLine` and `UserPromptSubmit` event
  payloads (`plugins/ai-agent-usage/claudeStatusLine.ts`:
  `normalizeClaudeStatusLine`/`claudePromptRequest`, unit-tested in
  `tests/claudeStatusLine.test.mjs`); fixed issue #6 (empty token graph, no
  request markers) along the way.
- [ ] Type the local HTTP request/response protocol itself (the `Soup.Server`
  handlers in `aiAgentUsageGraph.ts`/`aiAgentStatus.ts` stay `// @ts-nocheck`).
- [ ] Remove `// @ts-nocheck` incrementally as the affected file boundaries
  become typed.
- [ ] Enable stricter TypeScript compiler options once the stable boundaries
  above no longer depend on unchecked values.

When code touches an item above, its types and runtime validation are part of
that change, not a separate cleanup task.

## Teardown: widgets still relying on `destroy()` alone

A disposal that starts in C — session exit, or a parent destroyed — never
reaches a JS `destroy()` override, so a repeating `GLib` source survives it and
runs against a disposed actor. `break-timer` releases from the actor's `destroy`
signal (gwp-344, [`../implementation/object-model.md`](../implementation/object-model.md));
these still do not, each with a timer whose callback touches the actor:

- [ ] `plugins/clock/dateButton.ts` — one-second label update, no `_destroyed`
  field at all.
- [ ] `plugins/ai-agent-status/aiAgentStatus.ts` — two timers, no `_destroyed`
  field at all.
- [ ] `plugins/ai-agent-usage/aiAgentUsageGraph.ts` — `_destroyed` guards only
  the async continuation.
- [ ] `plugins/version-status/index.ts` — same.
- [ ] `plugins/cpu-load-monitor/cpuGraph.ts` — `_sample()` checks `_destroyed`
  first, which makes it harmless today but still leaves the source armed.
- [ ] `extension.ts` `FloatingMiniPanel.destroy()` destroys plugin actors in an
  unguarded loop: one widget throwing skips the teardown of all the others
  (the shape of issue #7, see `controlButton.ts`).

Only `break-timer` was seen failing in a real journal; the rest are the same
shape found while fixing it.

## Flaky tests

- [ ] `tests/ui/t-18-break-timer-reminders.sh:45` — "the break counts down"
  reads `0:09` instead of `0:10` now and then. The section at lines 33–45 drives
  ticks by hand while the widget's own one-second source is still live; it is
  frozen only at `:157`. One stray real tick between `$TICK(5)` and the read
  costs exactly the second observed. Freeze the tick for that section too.
- [ ] `tests/ui/t-28-screen-keyboard.sh` — about half the runs come back with
  stray letters of the other script ("љбб" for "абв", "đđ" for "ab") and a
  different assertion fails each time: the keymap the virtual input device
  types through is not settled when typing starts. A flaky test is worth less
  than no test, because its red stops meaning anything — it needs a wait on the
  keymap, not a retry.

## Versioning

Canonical docs: [`docs/process/release.md`](../process/release.md). Summary:

- `version` (integer EGO code, +1 per release) and `version-name` (semver
  `A.B.C`, currently `"0.1.0"`) in `extension-src/metadata.json`; `package.json`
  kept in sync.
- The **alpha** status is a release *channel* (`RELEASE_CHANNEL` in
  `extension-src/version.ts`), shown as a badge next to the version in the menu,
  the About group and bug reports — not encoded in the semver number.
- Release policy: **alpha `0.x.y`** now → **beta** once published on
  extensions.gnome.org → **`1.0.0`** once known-good across a wide range of OSes.

Done:

- [x] Show the version + `alpha` badge in the control-button menu and the
  preferences About group (`version.ts`, `systemInfo.ts`, `controlButton.ts`,
  `prefs.ts`).
- [x] CI + Release GitHub Actions: build/test on push/PR; manual
  (`workflow_dispatch`) version bump, pack, GitHub Release and best-effort EGO
  upload (`.github/workflows/`, `.github/scripts/`).
- [x] Issue-based release notes: milestone (one per release) → grouped GitHub
  Release body (hand-editable, version in URL), plus a generated `CHANGELOG.md`
  with a GNOME Shell version → plugin version support matrix
  (`.github/scripts/release-notes.mjs`, `docs/process/releases.json`). About links point
  to the running version's release notes.

## Panel roadmap

- See [Versioning](#versioning) for the alpha→beta→1.0.0 release policy and the
  integer EGO `version` vs. human-readable `version-name` split.
- [ ] Support installing versioned plugins from external repositories.
- [ ] Add a repository catalog with provenance, compatibility and permission
  data.
- [x] Add UI for adding, removing, ordering, enabling and configuring plugins
  (`prefs.ts`); searching external repositories is still pending.
- [x] Keep file configuration as the declarative source of truth beneath the
  UI (the preferences UI edits `widgets.json` via `configStore.ts`).
- [ ] Isolate plugin failures and provide rollback to the previous pinned
  revision.
- [x] **Panel presets, and what the "Mini Panel" quick-settings tile is for.**
  Decided: the tile is gone (#35) and presets are switched from the drag handle's
  menu — `docs/specification/use-cases/setup/presets.md`. The monitor set
  switches them too; per-application placement (#30) is still open.

## Requested features (backlog)

Grouped work items requested for the panel and widgets.

### Control menu / panel settings

- [x] Remove the "Auto Position" and "Control Functions" sections from the
  control button's context menu; move them into settings. The menu now has only
  "Settings…"; a preferences "Panel" page holds auto-position + orientation
  (stored in the panel GSettings, applied live); mouse gestures still work.

### cpu-load-monitor settings

- [x] Merge the "Temperature thresholds" and "Colours" groups: one row per
  temperature band (name + temperature + colour). Bands are data-driven in
  `options.bands`; names/count are fixed in the UI but editable in `widgets.json`.
- [x] Templated tooltip with a live preview (shared `tooltipTemplate.ts`).
- [x] Update-interval option.
- [x] Widget-width option.

### ai-agent-usage settings

- [x] Templated tooltip with a live preview.
- [x] Widget-width and update-interval options.
- [x] "Show requests" toggle + template integration (`{requests}` token).
- [x] Token-usage indicator: show/hide toggle and colour selection.
- [x] Window-reset (time-left) indicator: show/hide toggle and colour selection.

### Claude status-line slot

- [x] Never take `statusLine` from somebody else in silence: `installHook()`
  writes only when the slot is free or already the panel's, and drops a segment
  only where a dispatcher actually reads `status_line.d/`
  (`plugins/ai-agent-usage/statusLineSlot.ts`).
- [x] Show `taken`, `orphan` and `unreadable` on the panel — the status line's
  own red lamp cannot, because the line is what is missing — with what was
  found and what the panel would write instead; gone the moment the state is.
  Done by the panel's alert mark, which is a mechanism of its own and not
  Claude's: `docs/implementation/alerts.md`.
- [~] One deliberate gesture that takes the slot, naming what it replaces —
  **cancelled as written** (owner, 2026-12-22, `gwp-7#5`): the panel must never
  take a status-line script it cannot recognise, with or without a press. What
  replaces it: the `status_line.d` **slot** is a mechanism shared with the
  owner's task dispatcher, installed by whichever product finds it missing, and
  it needs a contract of its own — an owner, a version and a marker both sides
  recognise — before the panel may install it. See
  `extension-src/plugins/ai-agent-usage/README.md`, "When somebody else owns the
  line".

### break-timer reminders

Specification: [`../specification/break-timer.md`](../specification/break-timer.md).

- [x] Stage 1 — advance warning: a passive, focus-free on-screen message with a
  live countdown, appearing half a break before the break is due (5–30 s), and
  cancelling itself when the user goes idle long enough.
- [x] Stage 2 — break screen: an all-monitor dimmed modal that takes input but
  not focus, counts the break down, offers Postpone/Skip (each switchable off),
  and stands down for fullscreen apps, an active session idle inhibitor and the
  lock screen.
- [x] Persist the counters across a shell restart, with the restore rules in the
  spec (daily by boot and long absence, micro/rest by their break length).
- [x] Daily-counter reset: the boot is the day boundary, plus a long-absence
  reset (default 6 h), replacing the midnight-only rollover.
- [x] Update the defaults to rest 60 min, daily 8 h, daily enabled — three bars
  out of the box.
- [x] Settings rows for the reminder options (mode, lead time, postpone, skip,
  end-the-day-after).
- [ ] Revisit the daily-counter boundary from real use: a machine left on
  overnight leans entirely on the long-absence rule, and a midday reboot forgets
  the morning.
- [ ] Log the evening, the way the away stretches and the daily reset are
  logged. Today the day-end window being shown, a postpone, the plain limit
  message and any withdrawal print nothing, and only `dayEndSnoozedUntil`
  reaches the store — so "the window came up at 21:30 and its postpone worked"
  cannot be checked from a journal after the fact, and the double-popup
  regression leaves no trace at all outside a UI test. One line per raised and
  withdrawn daily reminder, with its reason, would make the evening as
  verifiable as the morning (found while closing gwp-344).

### clock settings

- [x] Time format template (standard Linux `date`/strftime string, `options.format`).

### New widgets

- [x] `gnome-menu` widget — categorised applications menu; configurable icon /
  text. Search over every name an application carries (translated and
  untranslated) and per-row right-click actions (`.desktop` actions, favorites
  toggle, edit the entry) are built; see
  [the widget page](../../extension-src/plugins/gnome-menu/README.md).
- [x] `favorites` widget — Places menu (Home, XDG dirs, GTK bookmarks);
  configurable icon / text.
- [x] `activities` widget — toggles the Activities overview; configurable
  icon / text.
- [x] `app-windows` widget — the focused application's icon and window count on
  the button, and a menu listing that application's windows **by title** (no
  thumbnails), for telling apart several windows of the same IDE that Alt+Esc
  shows as identical previews. Configurable order, row limit, menu width and
  whether other workspaces are included.

### Cross-cutting settings groundwork

- [x] A reusable templated-tooltip mechanism (`tooltipTemplate.ts`,
  template + live preview) shared by widgets, plus a shared width/update-interval
  option pattern.

### Truncated text with no way to read it

"Truncate only what stays reachable" (ux-principles, `core.md`) says an
ellipsis is only allowed where
the full value stays reachable. Two menus cut text that nothing then reveals:

- [ ] `app-windows` — a window title is ellipsized to the fixed menu width and
  a title *is* the row's information (a path, a browser tab). The width cannot
  follow the content (the popup has one fixed size), and the value cannot be
  shortened by us, so the row needs the route: a hover tooltip with the full
  title.
- [ ] `gnome-menu` — an application name is ellipsized rather than widening the
  popup. Same fix, or a narrower right-hand column so full names fit.

### Left over from the EGO guidelines audit (gwp-3, 2026-12-22)

Everything the audit found that was not fixed in the same pass, with the reason
it stayed. The rules and the full verdict:
[`../process/ego-best-practices.md`](../process/ego-best-practices.md).

- [ ] **`_destroyed` flags instead of a `Gio.Cancellable`** in nine classes
  (`sessionInhibitor`, `controlButton`, `cpuGraph`, `breakTimerGraph`,
  `version-status`, `favorites`, `aiAgentUsageGraph`, `caffeine`, and
  `aiCollector._running`). The guidelines say not to guard a lifecycle with a
  boolean; two of these already own a cancellable and keep the flag beside it. A
  systematic sweep of async continuations, not a local fix.
- [ ] **`GBinding`s are never unbound.** `bind_property` returns a binding
  dropped only on finalize, so after a live widget reload the transform keeps
  firing against a disposed target — `controlButton.ts`, `clock/dateButton.ts`,
  `ubuntu-system-status/quickButton.ts`, `indicatorsDrawer.ts`. Keep the returned
  binding and `unbind()` it in `destroy()`.
- [ ] **`mainPanel.ts` re-arms during teardown.** `destroy()` → `_deactivate()`
  releases the pointer watch and then calls `show()`, which can add it back
  because the mode is never reset: with the extension disabled the Shell keeps
  calling the handler and moving the top bar. Reset the mode at the top of
  `_deactivate()` or guard `_afterShown()`. (`_hideTimeoutId` there is dead code —
  removed nowhere because it is assigned nowhere.)
- [ ] **`extension.ts` destroys children before removing its own sources**, the
  reverse of the documented order. Nothing leaks today; a throw from a child's
  `destroy()` would leave an armed source.
- [ ] **`version-status` ships but cannot work from the store** — it reads
  `build-stamp.json`, which `pack.sh` excludes on purpose. Skip registering and
  listing it when the stamp is absent.
- [ ] **Glyphs where the guidelines want widgets**: `○◔◑◕●` as a fill meter,
  `⧗` and `●` as icons, substituted by code into the tooltip template. Replacing
  them with `St.Icon`/`BarLevel` stops the tooltip being a text template — a
  product decision, not a review fix.
- [ ] **`indicatorsDrawer` role lookup falls through to the last key**: `for (role
  in STATUSAREA)` leaves `role` holding the last key iterated when the indicator
  is not in `statusArea` at all, so an unregistered indicator is filtered or
  pinned under somebody else's role. Pre-existing upstream behaviour, spotted
  while reading for the audit.
- [ ] **`indicatorsDrawer` marks `_cloned` before the `apps-menu`/`places-menu`
  bail-out**, so those two are recorded as cloned while no clone exists and stay
  skipped for good.
- [ ] **`app-notifications` creates a GObject at import time** —
  `const MISSING_ICON = new Gio.ThemedIcon(...)` in `plugins/app-notifications/index.ts`.
  "Extensions MUST NOT create any objects ... during initialization", and Shexli
  flags it (`EGO-L-001`), so `npm run check:ego` on `dev` now reports one finding
  where it reported none. Outside the gwp-3 audit's scope — that widget was never
  in 0.2.4 — but it blocks the next upload: build the icon where it is used, or
  behind a lazy getter released in `disable()`.
