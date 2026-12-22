# Preferences smoke tests

The only suite that runs the **preferences process**: it opens every widget's
settings page and presses every control on it (`npm run test:prefs`). Back to
[tests](../index.md); why it exists is in [`README.md`](README.md).

- [`README.md`](README.md) — why the suite exists, the two regressions that shipped without it, how to run it and what it does not cover
- [`run.sh`](run.sh) — builds, then runs `widget-prefs-open.js` with `HOME` redirected to a throwaway directory (the AI widgets' *Configure* writes into `~/.claude`)
- [`widget-prefs-open.js`](widget-prefs-open.js) — walks `PLUGIN_DESCRIPTORS`, builds every widget page that declares `hasPreferences`, presses every control to a depth of 3, and builds the panel-level groups
