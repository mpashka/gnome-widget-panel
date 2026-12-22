# Presets

`@tag:presets`

Back to [implementation](index.md). What the user sees:
[`specification/use-cases/setup/presets.md`](../specification/use-cases/setup/presets.md).

## Storage

One GSettings key, `presets`, holding a JSON document:

```json
{"schema": 1, "active": "p2",
 "presets": [{"id": "p1", "name": "Home", "monitors": ["built-in"], "snapshot": {…}}, …],
 "noPreset": {…}}
```

A snapshot is the values of six panel keys: `widgets` (the raw JSON string),
`aligned`, `orientation`, `content-padding`, `main-panel`, `snap-monitor`. `pos-x`/`pos-y` are
deliberately absent — a preset carries the snap position, not a dragged spot.
`active` is `""` for the unnamed slot `noPreset`.

## The live keys are the active preset

Nothing listens for edits. The six live keys *are* the active slot; its stored
snapshot is stale until the user switches away, when `switchPreset` writes the
live values into the slot being left and returns the target's snapshot. So every
existing writer — preferences rows, dragging, widget settings — feeds the active
preset without knowing presets exist.

The same rule makes "New preset from current" a copy taken *now*: creating a
preset after an edit stores that edit in the preset that was active too. The
user-facing consequence is spelled out in the use case.

## Switching by monitor set

`MonitorWatcher` ([`monitorWatcher.ts`](../../extension-src/monitorWatcher.ts))
belongs to the extension, not the panel, so docking behind the lock screen
counts. Two seconds after the last `monitors-changed` it names the connected set
([`monitors.ts`](../../extension-src/monitors.ts)): `built-in + LEN P27u-20`,
sorted, by vendor and model. The connector is left out because one port meets
different monitors, the serial number because every desk would be a set of its
own.

The name is compared with the `monitor-set` key, the set seen last. Only a
*different* set switches: it activates the preset whose `monitors` lists it. So
a preset chosen by hand lasts until the set changes, through unlock and relogin
too. Preferences read `monitor-set` as well, so both processes agree on the name.
A set without a preset changes nothing, unless the
[`unknown-monitors`](../../extension-src/plugins/unknown-monitors/README.md)
widget is set to switch to **No preset**.

Names need `Meta.MonitorManager.get_logical_monitors()` (present in Shell 50);
a Shell that does not expose it never switches.

## Snapping on a monitor

`aligned` alone is ambiguous once a second monitor appears and moves the
coordinates. `snap-monitor` is the model of the monitor the panel snaps on. A
drag writes it, and a change of `aligned` fills it when empty; a forced move does not:
undocking moves the panel *before* the preset is left, and would otherwise store
the wrong monitor in it. Two monitors of one model are not told apart: the panel
stays on the one it is on, and coming from elsewhere goes to the first.

## Modules

- [`presets.ts`](../../extension-src/presets.ts) — gi-free types and pure
  operations (parse, serialize, switch, create, rename, remove), unit-tested in
  [`tests/presets.test.mjs`](../../tests/presets.test.mjs).
- [`presetStore.ts`](../../extension-src/presetStore.ts) — GSettings side:
  reads the live snapshot and applies one inside `delay()` / `apply()` on a
  private `Gio.Settings`, so the panel receives the six keys as one change.
  Never on the shared object: `delay()` does not end with `apply()`, and every
  later write through that object would be held back (`t-29` pins this).
- [`controlButton.ts`](../../extension-src/controlButton.ts) — the handle menu's
  preset section, rebuilt on every open and empty while there are no presets.
  Creating, renaming and deleting live in preferences only: they are
  configuration, which does not earn a menu row (`docs/process/ux.md`).
- [`prefsPresets.ts`](../../extension-src/prefsPresets.ts) — the **Preset**
  group, first on the page, with the row that chooses the preset for the
  connected monitors; deletion returns the previous raw value for the toast's
  Undo. The widget list in `prefs.ts` re-reads `widgets` on `changed::widgets`, since a switch from the
  menu rewrites it under an open window.

UI regression: [`t-29-presets.sh`](../../tests/ui/t-29-presets.sh),
[`t-37-preset-by-monitors.sh`](../../tests/ui/t-37-preset-by-monitors.sh),
[`t-36-snap-monitor.sh`](../../tests/ui/t-36-snap-monitor.sh).
