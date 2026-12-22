# Public presence: wiki, store listing, screenshots

`@tag:process`

Where users meet the project, and how to keep those places current. Back to the
[process index](index.md).

## Where things live

- **GitHub wiki** — <https://github.com/mpashka/gnome-widget-panel/wiki> — the
  user-facing entry point the extensions.gnome.org listing links to. It is a
  separate git repository:
  `git@github.com:mpashka/gnome-widget-panel.wiki.git` (branch `master`). Pages:
  `Home`, `Getting-Started`, `Widgets`, `AI-Agent-Workflow`, `_Sidebar`; images
  under `images/`, referenced by absolute raw URL
  (`https://raw.githubusercontent.com/wiki/mpashka/gnome-widget-panel/images/<file>`).
- **extensions.gnome.org (EGO)** —
  <https://extensions.gnome.org/extension/10381/gnome-widget-panel/> — the store
  listing. The homepage link shown there comes from the `url` field of
  [`../../extension-src/metadata.json`](../../extension-src/metadata.json) and is
  re-applied on every upload, so editing it only on the site does not stick —
  change the field. It points at the **wiki**, which is the page users should
  land on. `.github/scripts/release-notes.mjs` falls back to parsing the
  owner/repo out of this same field when `GITHUB_REPOSITORY` is unset; the
  `/wiki` suffix leaves that parse intact.
- **The user guide in this repository** —
  [`../specification/user-guide.md`](../specification/user-guide.md) — the authoritative
  description. Wiki pages summarise it and link to it; they must not contradict
  it.

## Screenshots

Regenerate them with [`../../tools/wiki-screenshots.sh`](../../tools/wiki-screenshots.sh):

```bash
npm run build
GWP_UI_MONITOR=1500x1400 tools/wiki-screenshots.sh    # -> dist/wiki-screenshots/
```

It boots the UI test harness's isolated headless GNOME Shell, fills the graph
widgets' sample buffers so a *graph* widget is not photographed empty, captures
the panel expanded and collapsed, then opens the preferences window, resizes it
to the work area and captures it whole. Give the virtual monitor enough height
for the settings window to fit; the crop is exactly the window frame.

The session runs with its own `HOME`: the preferences window looks for "Hide Top
Bar" under `GLib.get_home_dir()`, and with the real home it renders a
machine-specific "Hide Top Bar is still installed" warning that has no business
in a published screenshot.

Copy the PNGs into the wiki repository's `images/` and push.

## Releasing to the store

The Release workflow's EGO step drives the site the way a browser does. It
reported success while uploading nothing for two releases; both causes are fixed
in [`../../.github/scripts/ego-upload.py`](../../.github/scripts/ego-upload.py):

- the login form field is **`username`**, not the django-allauth `login` the
  script used to send, so the POST never authenticated;
- `/upload/` is no longer the upload endpoint. It serves a JS uploader whose
  target is announced in the page as `data-upload-api-url`
  (currently `POST /api/v1/extensions`, multipart, CSRF in the `X-CSRFToken`
  header). POSTing the form to `/upload/` answers **405**.

A failed login or upload now exits non-zero, so the workflow step goes red
instead of green. Verify credentials and the endpoint without queueing a
submission:

```bash
cfg secret run ego -- python3 .github/scripts/ego-upload.py --dry-run dist/*.shell-extension.zip
```

To upload by hand — the GitHub Release stays the reliable artifact:

1. Take `gnome-widget-panel@mpashka.github.com.shell-extension.zip` from the
   GitHub Release (or rebuild it with `npm run pack` — the same bytes).
2. `python3 .github/scripts/ego-upload.py dist/*.shell-extension.zip`, or use the
   form at <https://extensions.gnome.org/upload/> in a browser.
3. Run `npm run check:ego` first: it runs Shexli — the checker whose findings
   the reviewer sees — over the same zip and fails on any finding (see
   [`release.md`](release.md#shexli-before-ego-does)).
4. EGO requires the integer `version` in `metadata.json` to strictly increase,
   and reviewers read the **generated** `extension/*.js` — see
   [`release.md`](release.md) and the "Code formatting" section of
   [`../../AGENTS.md`](../../AGENTS.md).

A listing in **"Waiting for author"** means a reviewer expects a new upload from
you; uploading the next version is how that state is cleared.

## Checking the review state

[`../../tools/ego-status.py`](../../tools/ego-status.py) answers "is it approved
yet?" without credentials: `/extension-info/?uuid=<uuid>` returns 404 while the
extension is unpublished and JSON once it is live (exit code 10 vs 0).

Logged in — `EGO_USERNAME` or `EGO_LOGIN`, plus `EGO_PASSWORD` — it also reads
the pages the public gets a 404 for:

- `/extension/<id>/` — the per-version table: version → status (Unreviewed,
  Rejected, Active, Inactive) with a link to each version's review;
- `/review/<pk>/` — the **reviewer's comments** on that version and the findings
  of **Shexli**, EGO's automated checker: rule code, severity, the rule text and
  every file:line it hit.

```bash
cfg secret run ego -- tools/ego-status.py                # human-readable
cfg secret run ego -- tools/ego-status.py --comparable   # the snapshot a watcher stores
cfg secret run ego -- tools/ego-status.py --state ~/.cache/gwp-ego.json
cfg secret run ego -- tools/ego-status.py --dump-html /tmp/ego   # keep the HTML on a parse failure
```

### Answering the reviewer in the thread

The same `/review/<pk>/` page carries the author's own comment form, so a reply or
a question about the queue does not need a mailbox or a chat account:

```bash
cfg secret run ego -- tools/ego-status.py \
    --comment docs/requests/<task>/ego-ping.md --comment-version 0.2.4 --dry-run
```

Drop `--dry-run` to send. Two things make this safe to script:

- the author's form offers the single status **`none` ("No change")** — verified on
  every submitted version's page — so a comment cannot change a verdict or a
  queue position; the script refuses to post if the form ever offers more;
- after posting it re-reads the thread and fails unless the text is there, because
  a silent no-op would otherwise be indistinguishable from a delivered reminder.

The comment then shows up in `--comparable` under
`reviews.<version>.comments`, which is what makes "did we actually nudge them?"
a question with an answer. A reminder sent through a chat room is not checkable
that way and should not be the plan: it needs an account the maintainer may not
have, and it leaves no record anywhere the next session reads.

### Where the credentials come from

The script only ever reads `EGO_USERNAME`/`EGO_LOGIN` and `EGO_PASSWORD` from the
environment, which keeps this repository free of any credential handling — CI
supplies them as GitHub secrets. **Locally they are not exported anywhere**: they
live encrypted in the maintainer's private secret store, and `cfg secret run ego`
(the household CLI in `~/Projects/home/home-infra`) reads them at call time and
hands them to the child process, so no shell profile or file on disk holds the
password. Without that wrapper the script simply reports the author pages as
unavailable and falls back to the credential-free "is it published yet?" probe.

`--state` is what a watcher polls: it stores the comparable part of the result
and exits **20** the moment a status, a comment or a Shexli finding changes.
`--comparable` prints that same part instead of keeping a file, for a watcher that
stores the snapshot itself. It refuses to print a half-result: when the author
pages cannot be read (login failed, EGO down) it exits **2** with an empty stdout,
so a broken run is never mistaken for "the reviewer withdrew every comment".
Shexli findings are compared by rule code and hit count, not by `file:line` —
line numbers move with every rebuild and would otherwise flag a change on every
upload.

### The review state is watched for us

Waiting for a verdict is not work, so it is not a session's job: the card `gwp-3`
in the maintainer's local task dispatcher (`~/Projects/home/ai_dispatcher`, "Iron
Uvarov") carries a `script` watch that runs `tools/ego-status.py --comparable`
every few hours and raises the card the moment a status, a reviewer comment or a
Shexli finding moves. It goes through `cfg secret run` for the same reason as
above — the systemd service holds no password. Set up with:

```bash
ai_dispatcher watch add gwp-3 script \
    --command "cfg secret run ego -- tools/ego-status.py --comparable" \
    --cwd ~/Projects/github/m_pashka/gnome-widget-panel --every 4h --name ego-status \
    --reason "вердикт ревьюера EGO по загруженной версии"
ai_dispatcher watch list          # what it remembers about the review right now
```

🚨 **Arm it again after every upload.** The watch is dropped when the card stops
waiting, so a release leaves the next verdict unwatched: 0.2.4 was rejected on
17 December 2026 and nobody noticed for five days, because the watch had been
dropped on 8 November. Adding it is part of the release, not a follow-up — and a
fresh watch stores its baseline on the first pass, so a verdict that arrived
*before* it was armed is invisible unless `--was` names the state left behind.

The page markup is unversioned and changes without notice, so an unparsed page is
reported as an error, never as "nothing to see"; re-fix the selectors from
`--dump-html` output instead of guessing.

Reviewer feedback also arrives by **email** to the account owner. Fixing a review
comment always means a new release: EGO requires the integer `version` to
strictly increase, so the loop is fix → `bump=patch` release → upload the new zip.
Uploading a new version **auto-rejects** the previous one ("Auto-rejected because
of new version … was uploaded") — that is bookkeeping, not a verdict.
