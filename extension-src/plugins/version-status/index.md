# version-status widget (developer)

A developer widget that warns while GNOME Shell still runs the build it loaded
at login instead of the one just installed, and takes no space in the panel
while the two agree. Back to the [plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: the two instants it compares, the build stamp, the three states, the interactions, why it has no options, and its tests.
- [`index.ts`](index.ts) — the panel button: `LOADED_AT`, the stamp read, the 30 s re-check, the tooltip, the per-state style class and the self-hiding.
- [`versionState.ts`](versionState.ts) — gi-free verdict: `evaluateVersionState` returns the kind, whether the button is on screen, its icon, panel text and tooltip.
