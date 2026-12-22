# unknown-monitors widget

A question mark, on screen while presets exist and none is chosen for the connected monitors;
clicking it opens the preferences where one is chosen. Back to the
[plugins index](../index.md).

- [`README.md`](README.md) — when the mark is shown, the `onUnknown` option and the preset mechanism behind it
- [`index.ts`](index.ts) — the button: follows the `presets` and `monitor-set` keys and hides itself through `selfHidden`
- [`prefs.ts`](prefs.ts) — widget settings UI: the `onUnknown` choice between showing the mark and switching to No preset
