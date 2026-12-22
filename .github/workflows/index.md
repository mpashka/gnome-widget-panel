# GitHub workflows

Continuous integration and release automation for the GNOME Widget Panel. Back
to the [repository index](../../index.md); the versioning scheme and the
required secrets are in [`../../docs/process/release.md`](../../docs/process/release.md).

- [`README.md`](README.md) — what each workflow does in detail, plus the helper scripts in [`../scripts`](../scripts) they call
- [`ci.yml`](ci.yml) — build, type-check, unit-test and Shexli-check on every push (any branch) and pull request
- [`release.yml`](release.yml) — manually dispatched version bump: tests, packs and checks the EGO zip, tags, publishes a GitHub Release, submits to extensions.gnome.org
