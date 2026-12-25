# Atlas progress

## Done
- M0: setup.
- M1: audit, inventory script, model, checklist, story scripts.
- M2: signature, design system, build, browser tests, slice (cover, map, server-route dive, heartbeat plate, ranking story).

- M3: context, data, failure, delivery, status, repository and four flow plates; grand tour and all stories play.

- M4: all 32 public plates; every modelled item is on one (`build --complete`).

## Next
- M5: lenses, impact, trace, speaker view, exports, set pieces.

## Run
- `cd docs/diagrams && npm ci && npm run atlas` (inventory, model check, build, browser test).
- Open `docs/diagrams/index.html` (repository edition) or `shareable.html`.
- `npm run build -- --verify` records evidence hashes after re-checking changed files.

## Decisions
- Atlas files live only under `docs/diagrams/`, with their own dependencies. That folder is ignored so Tailwind skips it: add new files with `git add -f`.
- Plates are hand-placed on a 1320 x 640 sheet (`views/`). No layout library.
- Two committed editions; the internal edition is built elsewhere with `--overlay`.

## Assumptions
- `hiresight.innoshay.com` is the canonical site.

## Open questions
- See the end of `AUDIT.md`.
