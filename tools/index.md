# tools/

Developer and build tooling for the GNOME Widget Panel: the build
post-processor, the extensions.gnome.org status probe and the screenshot
helpers. Back to the [repository index](../index.md).

- [`README.md`](README.md) — the annotated description of every tool here, with the promotion and release pages they belong to
- [`format-generated.mjs`](format-generated.mjs) — build post-processor run after `tsc`: reinserts the "Code formatting" blank lines into every generated `extension/**/*.js`; idempotent
- [`ego-status.py`](ego-status.py) — reports where the extension stands on extensions.gnome.org: the public probe plus the author-visible version status, reviewer comments and Shexli findings
- [`wiki-screenshots.sh`](wiki-screenshots.sh) — regenerates the published screenshots headlessly on top of the UI test harness, into `dist/wiki-screenshots/`
- [`dev-screenshot/`](dev-screenshot/README.md) — helper GNOME Shell extension and script that capture a screenshot of the running dev shell for scripted debugging
