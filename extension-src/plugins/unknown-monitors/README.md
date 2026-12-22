# unknown-monitors widget

`@tag:widget-unknown-monitors` `@tag:presets`

Back to [plugins index](../index.md). Mechanism:
[`presets.md`](../../../docs/implementation/presets.md).

The bare table of contents is [`index.md`](index.md).

A question mark, on screen while presets exist and none is chosen for the
connected monitors. Clicking it opens preferences, where **Preset for these
monitors** is chosen. The widget follows the `presets` and `monitor-set` keys
and hides itself through `selfHidden`.

## Options

- `onUnknown` — `ask` (default): show the mark, keep the current preset;
  `no-preset`: switch to **No preset**, never show the mark. The switch is made
  by [`monitorWatcher.ts`](../../monitorWatcher.ts), which reads this option, so
  it also works while the panel does not exist (locked screen).

## Files

- `index.ts` — the button.
- `prefs.ts` — the option.
