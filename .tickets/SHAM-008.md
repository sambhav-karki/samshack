# SHAM-008: Depreciating Trolley Item Catalog, Scaling Card Fees & Cashback Perks

- **Status:** Done
- **Owner Skill:** `content-designer`
- **Branch:** `feature/SHAM-008-depreciation-catalog-fees` (branched from `develop`, merged into `develop`)
- **Depends On:** `SHAM-002`, `SHAM-007`

## Goal

Rebalance `src/data/items.ts`, `src/data/cards.ts`, and `src/data/upgrades.ts` to populate realistic resale depreciation ratios (`0.25–0.60` for normal goods, `0.85–1.30` for rare flippers), strictly scaling per-card minimum payment / cycle fee / late fee curves across all 8 card tiers, and new `cashback_bonus` trolley perks and permanent upgrades.

## Acceptance Criteria

- [x] Rebalanced all 46 items in `src/data/items.ts` with explicit `resaleRatio` and `baseValue = Math.round(cost * resaleRatio)`: `common`/`uncommon` items depreciate in `[0.25, 0.60]` (>= 65% of sellables), rare flippers span `[0.85, 1.30]` (e.g., `misprinted-vinyl-lp`, `vintage-game-cartridge`, `scalped-gpu-rig`, `vending-machine-route`, `delaware-shell-bundle`, `dead-mall-real-estate`, `leveraged-airline-buyout`, `sovereign-debt-tranche`), and pure-perk items have `resaleRatio: 0`.
- [x] Added >= 2 `cashback_bonus` trolley perk items (`receipt-rebate-app`, `corporate-kickback-ledger`) and a permanent `cashback-churn-stacker` upgrade in `src/data/upgrades.ts` (bringing permanent upgrades to 11).
- [x] Updated all 8 cards in `src/data/cards.ts` with strictly escalating `baseMinPayment`, `minPaymentRate`, `cycleFee`, and `lateFee` from `ShamShack Credit Builder` (`$5` min / `3%` / `$2` fee / `$15` late) up to `Mythic Sovereign Credit` (`$25M` min / `8%` / `$15M` fee / `$150M` late).
- [x] All 8 card tiers retain >= 2 scale-matched affordable trolley items and `$2T+` total unlockable credit limit for the `$1T + CS >= 670` win condition.
- [x] `tests/catalog.test.ts` validates depreciation ratios, rare flippers, cashback items, unique IDs/icons, and strictly scaling card fee/min-payment curves.
- [x] `npm.cmd test` and `npm.cmd run build` pass with zero errors.

## Technical Notes

- Implemented on branch `feature/SHAM-008-depreciation-catalog-fees` (`commit ef8861c`, merged into `develop` at `a20daf6`).
- All 46 catalog items use unique `kebab-case` IDs and unique `iconId` values.

## QA Sign-Off

- [x] Acceptance criteria verified (`commit ef8861c`, merge `a20daf6`)
- [x] Branch merged cleanly into `develop` (never `master`)
- **Notes:** Verified by `tests/catalog.test.ts` (11/11 tests including 100% `ItemIcon` ID parity). Note: adding the 11th upgrade (`cashback-churn-stacker`) exposed a 5-row CSS grid clip in `.upgrades-drawer-grid`, fixed in `SHAM-010` by updating the grid to 6 rows.
