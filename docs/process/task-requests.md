# Task request directories

`@tag:process`

Working files of individual tasks — one directory per task,
`docs/requests/<task-name>/`. This is where a task's **request**, **plan**,
**debug scripts**, captured logs and **reports** live while the work is running
and after it lands. The bare table of contents of that directory is
[`../requests/index.md`](../requests/index.md).

These files are **temporary, agent-facing work state**, not project
documentation: they are kept out of git (`.git/info/exclude`) unless the user
explicitly asks to commit one. Durable conclusions belong in
[`../specification/`](../specification/index.md),
[`../implementation/`](../implementation/index.md),
[`../testing/`](../testing/index.md) or [`index.md`](index.md) —
that directory is not a substitute for updating them.

## Conventions

- `request.md` — the task as it was given, verbatim where possible.
- `plan.md` — the staged plan with a status marker per item
  (`[ ]` todo · `[~]` in progress · `[X]` done · `[!]` blocked), ticked as work
  moves. The file, not memory, is the source of truth for progress.
- `manual-testing.md` — numbered manual steps for the user, recreated from
  scratch per session.
- `debug.sh` / `repro.sh` — task-scoped scripts; state-driven where they walk the
  user through steps.
- `report.md` / `review.md` — findings and outcomes.
- A bug task is named `issue-<N>`; other tasks get a short kebab-case slug.

## The task directories themselves are not listed

They are not in git and there are dozens of them, so any list kept here goes
stale the moment the next task starts — the one this page replaced named nine of
the thirty-eight directories that existed on disk. Use `ls docs/requests/`.
