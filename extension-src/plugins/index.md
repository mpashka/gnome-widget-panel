# Built-in plugins

Built-in widgets for GNOME Widget Panel: each lives in its own directory and exposes `index.ts` with
`create(parent, options)`, plus an optional `prefs.ts` declared in `registry.ts`. Back to the
[extension-src index](../index.md).

- [`README.md`](README.md) — how a widget directory is put together, the shared helpers, and the annotated catalog of every widget
- [`iconPicker.ts`](iconPicker.ts) — shared preferences helper: a searchable icon-chooser row over the display icon theme for the button widgets
- [`panelButtonContent.ts`](panelButtonContent.ts) — shared helper that builds the icon/label child for the clickable panel-button widgets
- [`registry.ts`](registry.ts) — process-independent widget metadata (label, description, `hasPreferences`, lazy preferences loader) used by the preferences UI
- [`ai-agent-status/`](ai-agent-status/index.md) — per-session Claude Code status dots (waiting for you / busy / idle) fed by lifecycle hooks
- [`ai-agent-usage/`](ai-agent-usage/index.md) — Codex/Claude Code/Gemini token usage graph and context/limit indicators
- [`app-notifications/`](app-notifications/index.md) — application AppIndicator/tray notification area
- [`app-windows/`](app-windows/index.md) — button listing the windows of the application in focus by title, with its live icon and window count
- [`break-timer/`](break-timer/index.md) — Workrave-style micro/rest/daily activity-based rest-reminder progress bars, with a warning and a dimmed break screen
- [`caffeine/`](caffeine/index.md) — toggle button that manually inhibits the screensaver/suspend via `org.gnome.SessionManager`
- [`clock/`](clock/index.md) — GNOME date menu button adapted to the floating panel
- [`cpu-load-monitor/`](cpu-load-monitor/index.md) — compact CPU load graph with temperature-aware color
- [`favorites/`](favorites/index.md) — button with a Places menu (Home, XDG user directories and GTK bookmarks)
- [`gnome-action/`](gnome-action/index.md) — button that runs a configurable GNOME action (windows overview, all applications, show desktop); multi-instance
- [`gnome-menu/`](gnome-menu/index.md) — button that opens a categorised applications menu with a search box over every application name
- [`keyboard-layout/`](keyboard-layout/index.md) — GNOME keyboard layout indicator clone
- [`launch/`](launch/index.md) — button that launches a configured command; multi-instance
- [`printscreen/`](printscreen/index.md) — button that opens the GNOME interactive screenshot UI
- [`screen-keyboard/`](screen-keyboard/index.md) — floating on-screen keyboard with Serbian Cyrillic and Latin letters, typing into the focused application
- [`ubuntu-system-status/`](ubuntu-system-status/index.md) — Ubuntu quick settings indicators for Wi-Fi, sound, battery and related system state
- [`unknown-monitors/`](unknown-monitors/index.md) — question mark shown while no preset is chosen for the connected monitors; a click opens the preferences
- [`version-status/`](version-status/index.md) — developer widget that warns while GNOME Shell still runs the build it loaded at login instead of the installed one
