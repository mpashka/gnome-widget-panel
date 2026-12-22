# Extension source

TypeScript source tree and static assets for the GNOME Shell extension; this is the source of truth,
and `../extension/` is generated from it by `npm run build`. Back to the
[repository index](../index.md).

- [`README.md`](README.md) — what every core module does, the plugin metadata registry and the runtime object model
- [`actorRelease.ts`](actorRelease.ts) — `clearOnDestroy`: clear an owner's reference when an actor parented elsewhere is destroyed
- [`aiCollector.ts`](aiCollector.ts) — the AI activity collector: the localhost server for Claude's hooks, the Codex/Gemini helper processes and the data they feed
- [`alertButton.ts`](alertButton.ts) — the panel's own alert mark: the triangle that appears when the extension has something to say about itself, and the tooltip that says it
- [`alerts.ts`](alerts.ts) — gi-free registry of the panel's own failures: what a producer publishes, how an id replaces a previous verdict and the verdict the mark draws
- [`ambient.d.ts`](ambient.d.ts) — ambient GJS/GNOME Shell type declarations for the whole TypeScript build, never emitted
- [`buildStamp.ts`](buildStamp.ts) — gi-free contract, parser and `commit[-dirty]` formatting for the `build-stamp.json` the build writes into the tree
- [`clickModifiers.ts`](clickModifiers.ts) — gi-free helper that strips everything but Shift/Ctrl from a Clutter event's modifier state
- [`colorUtils.ts`](colorUtils.ts) — gi-free colour and numeric helpers (`hexToRgb`, `toNumber`, `nowSeconds`) shared by the graph widgets
- [`configStore.ts`](configStore.ts) — reads and writes the `widgets` GSettings key, and runs the one-time legacy `widgets.json` migration
- [`contracts.ts`](contracts.ts) — typed contracts shared by host, registry and preferences
- [`controlButton.ts`](controlButton.ts) — the panel handle, its context menu (build identity, settings, release notes, store, bug report) and the movement controls
- [`duration.ts`](duration.ts) — gi-free `formatDuration` (`M:SS`, `H:MM:SS` past an hour) so every countdown in the panel reads the same
- [`extension.ts`](extension.ts) — GNOME Shell extension entrypoint, floating panel actor, positioning and error isolation
- [`indicatorsDrawer.ts`](indicatorsDrawer.ts) — reusable GNOME indicator clone drawer
- [`mainPanel.ts`](mainPanel.ts) — `MainPanelController`: hides or auto-hides the GNOME top bar per the `main-panel` GSettings enum
- [`metadata.json`](metadata.json) — the extension manifest: UUID, name, version, settings schema and supported shell versions
- [`monitorWatcher.ts`](monitorWatcher.ts) — switches the preset when the monitor set changes, and finds the monitor the panel snaps on
- [`monitors.ts`](monitors.ts) — gi-free names of a monitor and of a monitor set
- [`panelRotation.ts`](panelRotation.ts) — gi-free geometry for every Cairo widget: a surface's drawing box and the transform that turns it for a vertical strip
- [`panelText.ts`](panelText.ts) — `PanelText`, panel text drawn with PangoCairo so it can turn 90° in a vertical strip instead of being ellipsized
- [`pluginManager.ts`](pluginManager.ts) — the plugin registry and loader: instantiates plugin actors and, on a live reload, keeps the ones the change did not touch
- [`plugins/`](plugins/index.md) — built-in panel widgets, one directory per widget, plus the shared helpers and the metadata registry
- [`prefs.ts`](prefs.ts) — preferences UI to add, remove, reorder, enable and configure widgets
- [`prefsAiCollector.ts`](prefsAiCollector.ts) — the "AI collector" preferences group: master switch, per-agent switches and hook port
- [`prefsColor.ts`](prefsColor.ts) — shared preferences colour helpers (`hexToRgba`, `rgbaToHex`) and the unified `colorButton` factory
- [`prefsDuration.ts`](prefsDuration.ts) — shared settings row for a duration, with `±` buttons whose step follows the value
- [`prefsPresets.ts`](prefsPresets.ts) — the Preset group of the preferences window
- [`prefsTemplate.ts`](prefsTemplate.ts) — shared preferences tooltip-template editor (`addTemplateEditor`) used by the graph-widget prefs pages
- [`presetStore.ts`](presetStore.ts) — the `presets` GSettings key: reads the live snapshot and applies one as a single delayed change
- [`presets.ts`](presets.ts) — gi-free preset types and operations (switch, create, rename, remove)
- [`props.ts`](props.ts) — `definedProps`: strips `undefined`-valued keys before an initializer reaches a GObject constructor
- [`schemas/`](schemas/) — the GSettings schema copied into the generated extension and compiled by `./gwp install`
- [`sessionInhibitor.ts`](sessionInhibitor.ts) — shared `org.gnome.SessionManager` inhibitor access: hold one, release it, and ask whether anything else holds one
- [`stylesheet.css`](stylesheet.css) — the extension stylesheet: panel, handle, cloned indicators and the vertical-strip spacing rules
- [`systemInfo.ts`](systemInfo.ts) — version and build reporting, release-notes, changelog and store URLs, the system report, and prefilled GitHub issue URLs
- [`tooltip.ts`](tooltip.ts) — shared hover-tooltip positioning (`positionTooltip`) and show/hide animation used by the graph widgets
- [`tooltipTemplate.ts`](tooltipTemplate.ts) — shared `renderTemplate` for user-editable Pango-markup hover tooltips, loadable in both processes
- [`version.ts`](version.ts) — gi-free release-channel badge constant and the version-label formatting shared by the menu, About group and bug reports
- [`widgetConfig.ts`](widgetConfig.ts) — gi-free parse, validate and serialize of the `widgets` config document, plus `widgetInstanceKey`
