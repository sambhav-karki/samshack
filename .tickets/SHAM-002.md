# SHAM-002: Credit Cards, Trolley Items, Perks & Upgrades Catalog

- **Status:** Done
- **Owner Skill:** `content-designer`
- **Branch:** `feature/SHAM-002-items-cards-perks-catalog` (branched from `develop`, merged at `d9bde80`)
- **Depends On:** `SHAM-001`

## Goal

Author the satirical, balanced `SHAMSHACK_CATALOG` in `src/data/` spanning starter sidewalk flips on a `$100` `ShamShack Credit Builder` card all the way up to `$2T` `Mythic Sovereign Credit` lines and trillion-dollar debt tranches, plus leveled Cash upgrades and stackable trolley perks.

## Acceptance Criteria

- [x] `src/data/cards.ts` defines 8 escalating credit cards across all 5 tiers (`Starter`, `Gold`, `Platinum`, `Obsidian`, `Mythic`), beginning with `ShamShack Credit Builder` (`$100` limit, CS 300) through `Corner Store Secured` (`$500`, CS 360) up to `Mythic Sovereign Credit` (`$2T`, CS 790), each referencing `/assets/cards/<card-id>.png` with distinct `paletteKey` values.
- [x] `src/data/items.ts` defines 37 tiered trolley items spanning Tiers 1–8 including all 6 starter items (`Instant Ramen Pack`, `Gas Station Lighter`, `Thrift Store T-Shirt`, `Used Phone Charger`, `Cracked Headphones`, `Discount Sneakers`) plus rare/epic/legendary perk items covering all 7 `PerkKind` categories.
- [x] `src/data/upgrades.ts` defines 10 permanent Cash upgrades with scaling costs, max levels, and CS gates covering `sell_power`, `credit_limit_flat`, `credit_limit_pct`, `cs_multiplier`, `auto_flipper`, `luck`, and `flip_multiplier`.
- [x] `src/data/index.ts` exports the unified `SHAMSHACK_CATALOG` wired directly into `src/App.tsx`, `src/components/DeskDrawers.tsx`, and simulation tests.
- [x] All 8 card sprites and UI/icon slots are registered in `public/assets/MANIFEST.md` with exact dimensions and matching hex palettes.
- [x] Data integrity and simulation integration tests in `tests/catalog.test.ts` (10/10 tests) pass via `npm.cmd test` and `npm.cmd run build` succeeds cleanly.

## Technical Notes

- Every card tier has >= 2 dedicated scale-matched trolley items (`2%–65%` of card limit) verified by automated tests.
- Total unlockable credit limit exceeds `$2T` (`$2,005,025,528,100`), enabling `$1T` win debt without forcing critical over-limit utilization.

## QA Sign-Off

- [x] Acceptance criteria verified
- [x] Branch merged cleanly into `develop` (never `master`) — commit `d9bde80`
- **Notes:** Audited `src/data/cards.ts`, `src/data/items.ts`, `src/data/upgrades.ts`, `src/data/index.ts`, and `public/assets/MANIFEST.md`. Verified via `npm.cmd test` (`tests/catalog.test.ts`: 10/10 passed; `tests/e2e.test.ts`: 2/2 passed) and `npm.cmd run build` (0 TypeScript errors).
