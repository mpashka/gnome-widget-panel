# GNOME Widget Panel

Compact floating panel for Ubuntu/GNOME, inspired by XFCE panel widgets.
Independent widget repositories provide a manifest and GJS renderer. The first
integration target is `ai-agent-usage-widget`.

> 📖 **New here? Read the [User Guide](docs/specification/user-guide.md)** — what each widget
> does, its icon and settings, plus a walkthrough of the AI agent usage graph.
> The sections below are for building, installing and developing the extension.

The repository contains the working Floating Mini Panel based implementation as
TypeScript source under `extension-src/`, split into configured built-in
plugins. `npm run build` generates the installable GJS extension under
`extension/`.

## Current plugins

- `keyboard-layout`: GNOME keyboard layout indicator;
- `app-notifications`: application AppIndicator/tray notifications;
- `cpu-load-monitor`: compact CPU graph with temperature colors;
- `ai-agent-usage`: compact Codex/Claude Code token usage graph, context bar and
  limit bar;
- `clock`: GNOME clock/calendar button;
- `ubuntu-system-status`: Ubuntu Quick Settings indicators for Wi-Fi, sound,
  battery and related standard system state.

Plugin order, enabled state and per-widget options are configured in the
`widgets` GSettings key (schema
`org.gnome.shell.extensions.floating-mini-panel`); an empty key falls back to
the built-in default configuration. Changes apply live, no reload needed (see
[`docs/implementation/preferences.md`](docs/implementation/preferences.md)).

## Configure widgets

Open the preferences UI to add, remove, reorder, enable and configure widgets:

```bash
gnome-extensions prefs gnome-widget-panel@mpashka.github.com
```

Widgets that have their own settings (currently `ai-agent-usage`) show a settings
button that opens the widget's own settings dialog. The UI edits the same
`widgets` GSettings key; you can also edit it by hand with `gsettings`. See
[`docs/implementation/preferences.md`](docs/implementation/preferences.md).

## Install from extensions.gnome.org

The extension is published on the GNOME Extensions store:

- **https://extensions.gnome.org/extension/10381/gnome-widget-panel/**

Install it from that page (browser extension / GNOME Extensions app). Each
uploaded version goes through GNOME's manual review, so a freshly released
version may briefly show as *unreviewed* before it is approved. To pick the
right version for your GNOME Shell, see [`CHANGELOG.md`](CHANGELOG.md) (GNOME
Shell support matrix).

## Install development build

Everything — building, installing, the developer shell — goes through the one
script in the repository root. Run it with no arguments to see the current state
and the commands available:

```bash
./gwp            # status + the list of commands
./gwp install
```

`./gwp install` installs npm dependencies if needed, builds, compiles
schemas and copies the generated `extension/` tree to the user GNOME Shell
extensions directory. It reports the version it replaced and the version it
installed, each as `<version-name> (<commit>)` — with `-dirty` appended when the
build came from a modified working tree, since the version-name alone only moves
on a release.

The new extension uses UUID `gnome-widget-panel@mpashka.github.com`; it can be
tested without overwriting the previously installed Floating Mini Panel.

## Releases

The extension is currently **alpha** (pre-publication / early testing); the menu
and preferences show the version with an `alpha` badge (e.g. `0.1.0 (alpha)`).

Releases are cut manually from the GitHub **Actions → Release** workflow, which
bumps the version, packs a `…shell-extension.zip` (build it locally with
`npm run pack`), publishes a **GitHub Release** with the zip, and best-effort
submits it to **extensions.gnome.org** for manual review. See
[`docs/process/release.md`](docs/process/release.md) for the versioning scheme and details.

## Reload without logout (developer install)

`./gwp install` needs a logout/login on Wayland to take effect. For fast iteration
use the developer workflow instead:

```bash
sudo apt install mutter-dev-bin   # one-time: provides gnome-shell --devkit
./gwp dev-install                 # one-time: symlink the build tree into the extensions dir
./gwp dev                         # rebuild and run a nested GNOME Shell window
```

Edit sources, close the nested window (or press `Ctrl+C`), and rerun
`./gwp dev` to reload — no logout of your real session. `./gwp dev` disables
the extension in your main session, then runs an interactive nested GNOME Shell
in a window (`gnome-shell --devkit`) with the extension enabled in an isolated
dconf profile, and tails the log. See
[`docs/process/development.md`](docs/process/development.md) for details and alternatives.

## Development build

```bash
npm install
npm run build
npm run typecheck
```

Edit `extension-src/**/*.ts`; do not edit generated `extension/**/*.js`
directly. The current first TypeScript migration keeps runtime files under
`// @ts-nocheck` because this extension depends heavily on dynamic GObject and
private GNOME Shell APIs. Stable contracts should be typed incrementally.

## AI agent collection

The AI widgets are implemented inside this repository in GJS, but the collection
behind them is not a widget's job: it belongs to the extension
(`extension-src/aiCollector.ts`) and runs on the `ai-collector` setting, whether
or not an AI widget is on the panel. Switch it off and the widgets say so instead
of showing an empty graph. See `docs/implementation/ai-collector.md`.

- Claude Code: if `~/.claude/` exists, the collector starts a localhost HTTP
  endpoint and writes `~/.claude/gnome-widget-panel-claude-hook.js`; Claude
  `statusLine` is updated to call this hook. The hook renders the status line
  itself and only forwards stdin to the panel, so the status line survives a
  disabled or crashed extension. No cache file is used.
- Codex: the collector starts
  `extension/plugins/ai-agent-usage/helpers/codex-usage-helper.gjs` as a separate
  `gjs` child process. The helper parses `~/.codex/sessions/**/*.jsonl` and
  streams normalized JSON Lines over stdout.
- UI: one graph receives all provider updates from the collector, selects the fresh provider with
  the largest token consumption, and samples its token count, context usage and
  provider limit usage into the compact panel graph. Token samples below the
  idle threshold are drawn as zero; active samples are autoscaled against the
  maximum active token count in the recent scale window. Repeated reads of the
  same Codex `token_count` event are not treated as new consumption.
