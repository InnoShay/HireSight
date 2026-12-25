# Atlas progress

## Done
- M0: setup.
- M1: audit, inventory script, model, checklist, story scripts.

## Next
- M2: signature, design system, one vertical slice (cover, map, one dive, one living plate, one 5-step story).
- Check that Atlas files do not change the product's CSS or lint results.

## Check
- `node docs/diagrams/tools/inventory.mjs` then `node docs/diagrams/tools/check-model.mjs`

## Decisions
- Atlas files live only under `docs/diagrams/`, with their own dependencies.
- The specification is `docs/diagrams/BRIEF.md`.
- Stories name plates by the ids in `CHECKLIST.md`; plates are built from M2.

## Assumptions
- `hiresight.innoshay.com` is the canonical site.

## Open questions
- See the end of `AUDIT.md`.
