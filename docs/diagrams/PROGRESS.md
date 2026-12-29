# Atlas progress

## Done
- M0: setup.
- M1: audit, inventory script, model, checklist, story scripts.
- M2: signature, design system, build, browser tests, slice (cover, map, server-route dive, heartbeat plate, ranking story).

- M3: context, data, failure, delivery, status, repository and four flow plates; grand tour and all stories play.

- M4: all 32 public plates; every modelled item is on one (`build --complete`).

## Done in M5
- Lenses (status, where it runs, resume data, test coverage, cost), pull the plug, trace, exploded view, set pieces (heartbeat, ride the request, assembly, one resume, the order holds), gallery, you-are-here inset, SVG/PNG export in the page, `npm run export` (SVG, PNG, PDF, filmstrips, video), README section, CLAUDE.md rule, launch entry.

## M5 proof
- Two hostile passes and two design passes: no blocking findings left.
- Blind reader: rounds scored 13, 5, 13, 13, 11 and then 14 of 15 (strict), which passes; earlier misses led to plates or rows (`rules`, `results`, `behaviour`, `absent`).
- Three screen sizes, both themes and reduced motion run in the browser test, with keyboard paths. A separate keyboard-only pass over the set pieces, 390 px and 800 px windows, load time (under 0.1 s) and frame rate (60 fps on this machine) were checked once. Motion was judged mostly from stills.
- Limit: at phone width the plates fit but are small, and need zooming; touch gestures are untested.

## Completeness pass (after M5)
- Checked against BRIEF sections 3, 5 and 6. Added: playback on the flow plates, sequence plates for reopening a run and the contact form, failure paths for sign-in, explaining and deletion, a first-load monogram, the pointer tilt on the exploded view, and swipe past chapter cards.
- The brief's single canvas, built next (M7): plate 0 holds every plate. `src/canvas.js` lays them out; a new plate joins a district there, or falls into Reference.

## Skipped, with reason
- Ownership lens: no owners are declared anywhere. Time-lapse: the history shows file updates, not architecture growing. Sound: optional, not built. CI staleness check: proposed only; the repository has no CI.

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
