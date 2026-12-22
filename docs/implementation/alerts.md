# The panel alert mark: how the panel tells its user about itself

`@tag:alerts`

Parent: [`index.md`](index.md). Code: [`../../extension-src/alerts.ts`](../../extension-src/alerts.ts)
(registry and verdict, gi-free), [`../../extension-src/alertButton.ts`](../../extension-src/alertButton.ts)
(the actor). Tests: [`../../tests/alerts.test.mjs`](../../tests/index.md),
[`../../tests/ui/t-38-alert-mark.sh`](../testing/ui-testing.md).

## The gap this closes

A widget reports the world; an **alert** reports the extension. Before this
existed, every failure the extension could not hide went to the journal and
nowhere else:

- a widget whose `create()` threw was skipped and logged
  (`pluginManager.ts`), so the symptom was a widget that was simply not on the
  panel;
- an invalid `widgets` key fell back to the defaults and logged
  (`configStore.ts`);
- Claude's status line owned by somebody else was left alone and logged
  (`claudeHook.ts`), so the symptom was a graph with no Claude in it.

In each case the extension knew exactly what was wrong at the moment it went
wrong, and told nobody who could act on it. The journal is for investigating a
rare case afterwards, not for delivering a message that is known right now.

## The shape

One **registry** per extension, created in `enable()` beside the AI collector and
for the same reason: the panel is destroyed on every screen lock and rebuilt on
unlock, so a warning that still stands must not live in it.

A producer publishes a **verdict, not an event**: on every check it either
applies its current alert or clears its id. Nothing has to remember whether it
complained before, and a cause that fixes itself clears itself. Re-applying
identical text is a no-op, so a producer may re-check on a timer without
redrawing the panel every tick.

| Piece | Who it is | What it knows |
| --- | --- | --- |
| `PanelAlert` | one cause, keyed by `id` | severity, a title, and facts one per line |
| `AlertRegistry` | the extension | the current set, and who is watching it |
| `summarizeAlerts()` | gi-free verdict | icon, colour class, tooltip, and whether the mark is on screen |
| `AlertButton` | the panel | draws the verdict, hover shows it |

**Severity is two values on purpose.** `error` — the panel cannot do the job at
all; `warning` — it did what it safely could and something is missing because of
it. The mark takes the colour of the loudest alert standing (`.panel-alert-error`
red, `.panel-alert-warning` amber), because a mark that is always one colour
stops telling those two apart.

## Why the mark is not a widget

Its name is the owner's, 2026-12-22 (`gwp-7#6`): **panel alert mark** in text for
people, `alerts` / `.panel-alert-*` in the code.

It is built by the panel itself, like the control button, and is **not** in the
`widgets` key:

- an alert has to reach someone who did not ask for it, and a widget nobody
  added is a widget nobody hears;
- the `widgets` key is the one source of truth for *configuration*
  ([`architecture.md`](architecture.md)); a widget the key could not remove would
  make it a partial one.

It is the **last child** of the panel and kept there: a live reload places the
configured widgets at child indices `1..n` and pushes whatever follows along, so
appending needs no index arithmetic anywhere else.

While nothing is wrong it is present but invisible (`selfHidden`, see
[`../../extension-src/contracts.ts`](../../extension-src/contracts.ts)), the same
mechanism the [`version-status`](../../extension-src/plugins/version-status/README.md)
widget uses — a warning is on screen only while it stands. It follows the panel's
collapse like every other child: collapsing is the user saying "out of my way",
and a mark that ignored it would be the panel arguing with a deliberate gesture.

## Producers

| Id | Producer | When |
| --- | --- | --- |
| `claude-status-line` | [`plugins/ai-agent-usage/slotAlert.ts`](../../extension-src/plugins/ai-agent-usage/slotAlert.ts), published from `aiCollector._reportSlot()` | the Claude status-line slot is `taken`, `orphan` or `unreadable` — see [the slot states](../../extension-src/plugins/ai-agent-usage/README.md) |

Claude not being installed is **not** a producer: a machine without Claude Code
is a normal machine, not a fault. Collection switched off clears the alert too —
with nothing collecting there is nothing the slot could deliver.

The failures listed under "The gap this closes" that are *not* in the table are
not reported yet; each is a separate change, and each only has to publish an
alert with its own id.

## Related

- [`../process/ux.md`](../process/ux.md) — "a warning is shown only while it
  stands", the rule this follows.
- [`object-model.md`](object-model.md) — who owns which actor and subscription.
- [`ai-collector.md`](ai-collector.md) — the first producer's owner.

Back to the [implementation index](index.md).
