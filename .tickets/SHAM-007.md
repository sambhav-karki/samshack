# SHAM-007: Resale Depreciation, Per-Card Autopay & Fees, 5-Cycle Inflation, and Bankruptcy Engine

- **Status:** Done
- **Owner Skill:** `engine-architect`
- **Branch:** `feature/SHAM-007-depreciation-autopay-inflation-engine` (branched from `develop`, merged into `develop`)
- **Depends On:** `SHAM-001`, `SHAM-005`

## Goal

Introduce roguelike economic tension into the pure TypeScript simulation engine (`src/engine/`): realistic resale depreciation (`resaleRatio`), `cashback_bonus` perk stacking, per-card scaling minimum payments & flat billing-cycle fees, toggleable per-card `AUTOPAY: MIN`, missed payment late fees and `-25` CS penalty, 5-cycle inflation scaling trolley prices, and deterministic Bankruptcy (`status = 'lost'`).

## Acceptance Criteria

- [x] Resale payout formula enforces `Math.round(buyPrice * resaleRatio * sellPower * perkFlipMultiplier)` in `getItemFlipCash()` (`src/engine/simulation.ts`), allowing normal items (`0.25–0.60`) to depreciate at `1.0x` Sell Power and turn profitable as Sell Power / Flip Multiplier perks stack.
- [x] Added `cashback_bonus` perk kind to `PerkKind` and stacked `activeCard.cashbackRate + stats.cashbackBonus` on trolley purchases.
- [x] Per-card scaling `baseMinPayment`, `minPaymentRate`, `cycleFee`, `lateFee`, `autopayMin`, and `paidThisCycle` added to `CardTemplate` / `CreditCard`, with `getCardMinimumPayment()` and `toggleCardAutopay()`.
- [x] Flat `cycleFee` is added to card balance **before** utilization is locked at statement close; autopay deducts minimum due from Cash when enabled or assesses `lateFee` + `-25 CS` penalty (`missedPaymentPenalty`) on default/missed manual payment.
- [x] 5-cycle inflation (`computeInflationMultiplier(cycleNumber) = Math.pow(1.2, Math.floor((cycleNumber - 1) / 5))`) scales spawned trolley item prices (`1.0x` cycles 1–5, `1.2x` cycle 6, `1.44x` cycle 11).
- [x] Bankruptcy detection (`checkBankruptcy()`) transitions `state.status = 'lost'` with `bankruptReason` when defaulting with `$0` cash and all cards maxed out, or when Flip Tray has no sellable items and `cash + totalAvailableCredit < cheapestTrolleyItem.cost`.
- [x] Save schema bumped to `SAVE_SCHEMA_VERSION = 4` (`shamshack_save_v4`) in `src/storage/saveStore.ts` with full field validation.
- [x] `src/engine/` remains 100% pure TypeScript (zero React, DOM, or `Math.random()`).
- [x] `npm.cmd test` and `npm.cmd run build` pass with zero errors.

## Technical Notes

- Implemented on branch `feature/SHAM-007-depreciation-autopay-inflation-engine` (`commit 460f718`, merged into `develop` at `f0dd237`).
- Protected `$1T` debt + `Credit Score >= 670` win condition and deterministic `SeededRng` replay across all new cycle/inflation/bankruptcy code paths.

## QA Sign-Off

- [x] Acceptance criteria verified (`commit 460f718`, merge `f0dd237`)
- [x] Branch merged cleanly into `develop` (never `master`)
- **Notes:** Verified by `tests/engine.test.ts` (32 tests) and `tests/e2e.test.ts` (3 tests); `npm.cmd test` (`46/46`) and `npm.cmd run build` pass with 0 errors.
