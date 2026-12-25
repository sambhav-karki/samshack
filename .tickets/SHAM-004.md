# SHAM-004: Pre-Approved Mailer Inbox, Machines & Auto-Save Integration

- **Status:** Backlog
- **Owner Skill:** `engine-architect`, `ui-animator`
- **Branch:** `feature/SHAM-004-mailers-machines-autosave` (branched from `develop`)
- **Depends On:** `SHAM-002`, `SHAM-003`

## Goal

Complete the core incremental roguelike loop by adding the timed Pre-Approved Mailer inbox (accept/shred offers), the Automated Machine Shop, and automatic local save/resume persistence via `src/storage/saveStore.ts`.

## Acceptance Criteria

- [ ] Mailers spawn deterministically on a cadence driven by `SeededRng`, count down to expiration, and support **Accept** (opens new card/limit boost + signup bonus + score impact) or **Shred** (dismisses cleanly).
- [ ] Machine Shop displays available machines with live scaling cost, owned count, and debt/cash per second contribution; purchasing deducts cash (or charges credit) and updates passive rates immediately.
- [ ] `saveStore` auto-saves the active run every 5 seconds and on major purchases/mailer actions, restoring seamlessly on page reload.
- [ ] A **New Run** button clears the active save and starts a fresh seeded run (with optional custom seed input).
- [ ] Vitest tests cover mailer acceptance/expiration, machine purchasing/scaling, and save/reload continuity.
- [ ] `npm test` and `npm run build` pass cleanly.

## Technical Notes

- Keep mailer/machine mutations as pure engine functions (`acceptMailer`, `shredMailer`, `buyMachine`) tested in `tests/`.
- Use `mailerVariants` and `cardSlamSpring` in `src/styles/animations.ts` for incoming junk mail and shred animations.

## QA Sign-Off

- [ ] Acceptance criteria verified
- [ ] Branch merged cleanly into `develop` (never `master`)
- **Notes:** _Pending_
