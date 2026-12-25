# SHAM-004: Mailer Pile, Countertop Machines & Auto-Save Integration

- **Status:** Backlog
- **Owner Skill:** `engine-architect`, `ui-animator`
- **Branch:** `feature/SHAM-004-mailers-machines-autosave` (branched from `develop`)
- **Depends On:** `SHAM-002`, `SHAM-003`

## Goal

Complete the core incremental roguelike desk loop by wiring the left-hand timed Pre-Approved Mailer pile (accept/shred), edge-tabbed Machine/Upgrade drawers on the `640 × 360` desk, and automatic local save/resume persistence via `src/storage/saveStore.ts`.

## Acceptance Criteria

- [ ] Mailers spawn deterministically on a cadence driven by `SeededRng`, stack on the left side of the desk with countdown ticks, and support **OPEN/ACCEPT** (adds card/limit + signup bonus + score impact) or **SHRED** (dismisses cleanly).
- [ ] Edge folder tabs open the countertop Machine & Upgrade drawers on the `640 × 360` grid with scaling costs, owned counts, and immediate passive debt/cash rates.
- [ ] `saveStore` auto-saves the active run every 5 seconds and on major purchases/mailer actions, restoring seamlessly on page reload.
- [ ] A diegetic **NEW RUN** stamp clears the active save and starts a fresh seeded run (with optional seed input).
- [ ] Vitest tests cover mailer acceptance/expiration, machine purchasing/scaling, and save/reload continuity.
- [ ] `npm test` and `npm run build` pass cleanly.

## Technical Notes

- Keep mailer/machine mutations as pure engine functions (`acceptMailer`, `shredMailer`, `buyMachine`) tested in `tests/`.
- Use pixel-snapped `mailerVariants` and `cardSlamTransition` from `src/styles/animations.ts` for incoming junk mail and shredding.

## QA Sign-Off

- [ ] Acceptance criteria verified
- [ ] Branch merged cleanly into `develop` (never `master`)
- **Notes:** _Pending_
