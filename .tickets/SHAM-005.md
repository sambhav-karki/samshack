# SHAM-005: Billing-Cycle Credit Score Rebalance (Balance Scale & Luck)

- **Status:** Done
- **Owner Skill:** `engine-architect`
- **Branch:** `feature/SHAM-005-billing-cycle-cs-rebalance` (branched from `develop`, merged into `develop`)
- **Depends On:** `SHAM-001`

## Goal

Remove continuous per-second Credit Score drift and rebalance Credit Score updates so they only recalculate when a 30-second Billing Cycle statement closes, scaled by total balance (`log10`) and influenced by the player's `luck` stat.

## Acceptance Criteria

- [x] Per-second and mid-cycle Credit Score changes removed from `src/engine/` (`creditScore` only changes at billing cycle close).
- [x] Real-time Billing Cycle timer (`BILLING_CYCLE_SECONDS = 30`) tracks `billingCycleNumber`, `billingCycleElapsed`, and captures `lastStatementSummary` (`cycleNumber`, `utilization`, `balanceScale`, `luckTriggered`, `luckMultiplier`, `baseDelta`, `finalDelta`, `reason`).
- [x] Starting `creditScore` verified at `300` (range `200–850`).
- [x] Utilization brackets applied on statement close: `0%` (`-2`), `1%–14%` (`+6`), `15%–29%` (`+3`), `30%–74%` (`-5`), `75%+` (`-12`).
- [x] Balance scaling applied via `balanceScale = Math.max(0.35, Math.log10(Math.max(10, totalDebt)) - 1)`.
- [x] Seeded Luck roll at statement close multiplies positive gains (`1.25x–2.0x`) and cushions negative drops (`0.50x–0.85x`).
- [x] `tests/engine.test.ts` verifies no mid-cycle CS changes, `$15` vs `$10,000` balance scaling, and Luck positive/negative effects (`39/39` tests passing).
- [x] `npm run build` succeeds with zero TypeScript or Vite errors.

## Technical Notes

- Save schema bumped to `SAVE_SCHEMA_VERSION = 3` (`shamshack_save_v3`) in `src/storage/saveStore.ts`.
- Exported pure helpers `getUtilizationBracket`, `computeBalanceScale`, `computeStatementLuckChance`, and `evaluateStatementClose` in `src/engine/simulation.ts`.

## QA Sign-Off

- [x] Acceptance criteria verified (`commit 7696a50`)
- [x] Branch merged cleanly into `develop` (never `master`)
- **Notes:** `npm.cmd test` passed `39/39` across 3 test files; `npm.cmd run build` succeeded with 0 errors.
