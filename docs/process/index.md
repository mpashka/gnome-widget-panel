# Process

How work is done in this repository: building and iterating, shipping a release, filing and
fixing bugs, and the code-quality bar every change is held to.
Parent: [documentation](../index.md).

- [`README.md`](README.md) — what this category covers and the full annotated list of its pages
- [`development.md`](development.md) — the reload-without-logout developer workflow: symlink install, nested GNOME Shell runner, dev GSettings profile, screenshot driver
- [`release.md`](release.md) — the branch model, what a change bumps, the versioning scheme, release notes, the CHANGELOG / GNOME support matrix and the GitHub Actions
- `releases.json` — machine-readable release ledger (version, code, date, supported GNOME versions, notes URL, issues), read by the Release workflow
- [`bug-report-howto.md`](bug-report-howto.md) — searching existing issues before filing one, and the rule for filing bugs (configuration plus screenshot or screencast)
- [`bug-fixing-workflow.md`](bug-fixing-workflow.md) — the staged bug-fixing workflow, the subagent roles that drive it and the debugging methods for Shell-only bugs
- [`ego-best-practices.md`](ego-best-practices.md) — the extensions.gnome.org review guidelines rule by rule against this extension: what it satisfies, what the 0.2.4 rejection cost, what is still open
- [`promotion.md`](promotion.md) — the public presence: the GitHub wiki, the extensions.gnome.org listing, the published screenshots and the manual store upload
- [`ux.md`](ux.md) — the interaction bar every widget is held to: design from the use case, weigh steps by frequency, preserve state through Undo, earn a shortcut
- [`code-quality.md`](code-quality.md) — modularity, uniform naming across the codebase and per-widget documentation: the rules that keep the cost of change from growing
- [`repository-layout.md`](repository-layout.md) — what every directory and root file is for, and the path a change travels from an edit to a running panel
