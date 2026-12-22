# GitHub workflows index — CI and release automation

`@tag:versioning`

The bare table of contents is [`index.md`](index.md).

Continuous integration and release automation. Full details, the versioning
scheme and required secrets are in
[`../../docs/process/release.md`](../../docs/process/release.md).

## Files

- `ci.yml` — build, type-check, unit-test and Shexli-check on every push (any
  branch) and pull request (`npm ci` → `npm run typecheck` → `npm test` →
  `npm run check:ego`).
- `release.yml` — manually dispatched (`workflow_dispatch`, `bump` =
  patch/minor/major). Bumps the version, tests, packs the EGO zip and checks it
  with Shexli, commits +
  tags the bump, publishes a GitHub Release and best-effort submits to
  extensions.gnome.org.

## Helper scripts ([`../scripts`](../scripts))

- `bump-version.mjs` — increment `version-name` (A.B.C) and the integer EGO
  `version` in `metadata.json`, sync `package.json`, export the new version to
  `$GITHUB_OUTPUT`.
- `pack.sh` — build and zip `extension/` into
  `dist/<uuid>.shell-extension.zip` (metadata.json at root, no compiled schema);
  also runnable locally via `npm run pack`.
- `shexli-check.sh` — run Shexli, the static checker EGO runs on every upload,
  over the zip and fail on any finding; locally `npm run check:ego` (packs first).
- `release-notes.mjs` — collect the release milestone's closed issues into
  `dist/release-notes.md` (the GitHub Release body) and regenerate `CHANGELOG.md`
  + `docs/process/releases.json` (the GNOME support matrix / overview).
- `ego-upload.py` — best-effort upload of the zip to extensions.gnome.org for
  manual review (no official API; see the caveat in `release.md`).

Back to the [repository index](../../index.md).
