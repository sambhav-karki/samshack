# SHAM-001: Core Real-Time Tick Loop, Utilization & Credit Score Engine

- **Status:** Backlog
- **Owner Skill:** `engine-architect`
- **Branch:** `feature/SHAM-001-core-tick-loop` (branched from `develop`)
- **Depends On:** None

## Goal

Implement the pure TypeScript simulation engine in `src/engine/` that powers real-time ticks, card charging/repayment, interest accrual, credit utilization calculations, dynamic Credit Score updates, and the `$1T + >= 670` win condition check.

## Acceptance Criteria

- [ ] `createInitialState(seed)` returns a valid starting `GameState` with one starter credit card, initial cash, and starting Credit Score (`>= 670`).
- [ ] `tickGame(state, dt)` advances elapsed time, clamps `dt` (e.g. `<= 0.25s`), accrues APR interest and passive machine output, ticks billing cycles, and enforces minimum payments or delinquency penalties.
- [ ] Pure action helpers exist for `chargeCard(state, cardId, amount)` and `payCard(state, cardId, amount)` with cashback and cash validation.
- [ ] `computeStats(state)` computes `totalDebt`, `totalCreditLimit`, `utilization`, `debtPerSecond`, and `creditScore` deterministically without `NaN` or `Infinity`.
- [ ] Credit utilization tiers smoothly affect Credit Score (rewarding `<= 30%` utilization and timely payments; penalizing `> 70%` utilization, over-limit balances, and missed minimums), clamped to `[300, 850]`.
- [ ] Win condition sets `status = 'won'` when `totalDebt >= 1_000_000_000_000` ($1T) **and** `creditScore >= 670` (and stays `'running'` if debt >= $1T with score `669`).
- [ ] Comprehensive Vitest suite in `tests/engine.test.ts` (and/or `tests/simulation.test.ts`) passes via `npm test`.
- [ ] `npm run build` succeeds with zero TypeScript errors.

## Technical Notes

- Keep `src/engine/` 100% pure TypeScript (no React, no DOM, no `Math.random()`).
- Use `SeededRng` from `src/engine/rng.ts` and types from `src/engine/types.ts`.
- Verify floating-point precision when total debt approaches `$1,000,000,000,000`.

## QA Sign-Off

- [ ] Acceptance criteria verified
- [ ] Branch merged cleanly into `develop` (never `master`)
- **Notes:** _Pending_
