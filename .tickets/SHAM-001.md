# SHAM-001: Core Trolley, Flip, Utilization & Credit Score Engine

- **Status:** Done
- **Owner Skill:** `engine-architect`
- **Branch:** `feature/SHAM-001-core-trolley-engine` (branched from `develop`, merged at `fe8b70e`)
- **Depends On:** None

## Goal

Implement the pure TypeScript simulation engine in `src/engine/` and versioned persistence in `src/storage/saveStore.ts` that power the real-time sidescrolling trolley, credit-card purchases, Flip Tray cash payouts, Pay Card modes (`min` / `sweetspot` / `custom`), utilization-driven Credit Score dynamics (`200–850`), card tier unlocks, perks/upgrades, auto-flipping, and the `$1T + >= 670` win condition.

## Acceptance Criteria

- [x] `createInitialState(seed, catalog)` returns a deterministic starting `GameState` at Credit Score `300` (range `200–850`), starting card `ShamShack Credit Builder` (`$100` limit), `$25` Cash, `1.0x` Sell Power, and 3 starter items spaced across the `448px` trolley track.
- [x] `tickGame(state, dt, catalog)` clamps `dt <= 0.25s`, scrolls & despawns trolley items, spawns new items deterministically via `SeededRng`, accrues APR interest, ticks billing cycles with auto-minimum pay or `-15 CS` delinquency penalties, and runs unlocked Auto-Flipper ticks.
- [x] Pure action helpers exist for `buyTrolleyItem`, `sellFlipItem`, `sellAllFlipItems`, `payCard` (`min`, `sweetspot`, `custom`), `unlockCard`, `setActiveCard`, and `buyUpgrade`, with Flip Tray payouts calculated as exact `ItemBaseValue * SellPower * PerkMultipliers`.
- [x] `computeStats(state)` deterministically computes `totalDebt`, `totalCreditLimit`, `utilization`, `utilizationZone`, `creditScore`, `creditTier`, `csRatePerSecond`, `sellPower`, `perkFlipMultiplier`, `effectiveFlipMultiplier`, `luck`, `csMultiplier`, `autoFlipRate`, and `winProgress` without `NaN` or `Infinity`.
- [x] Utilization brackets smoothly drive Credit Score (`1%–14%` sweet spot fastest at `+1.8/s * csMultiplier`, `15%–29%` healthy `+0.55/s`, `0%` stagnant `-0.08/s` above 250, `30%–59%` high `-1.2/s`, `60%+` critical `-3.0/s` / `-5.0/s` over-limit), clamped to `[200, 850]`.
- [x] Win condition sets `status = 'won'` when `totalDebt >= 1_000_000_000_000` ($1T) **and** `creditScore >= 670` (staying `'running'` at `$1T` debt with `669` CS).
- [x] Versioned `localStorage` persistence (`saveGame`, `loadGame`, `clearSave`, `hasSave`) in `src/storage/saveStore.ts` validates schema v2 cleanly.
- [x] Comprehensive Vitest suite in `tests/engine.test.ts` (24/24 tests) passes via `npm.cmd test`, and `npm.cmd run build` passes with zero TypeScript errors.

## Technical Notes

- Verified 100% pure TypeScript in `src/engine/` (`types.ts`, `rng.ts`, `format.ts`, `simulation.ts`, `index.ts`): zero React imports, zero DOM/localStorage globals, zero `Math.random()` calls.
- Verified trillions-scale precision (`roundCents` switches to integer rounding above `1e13` to prevent float drift near `$1T`).

## QA Sign-Off

- [x] Acceptance criteria verified
- [x] Branch merged cleanly into `develop` (never `master`) — commit `fe8b70e`
- **Notes:** Audited `src/engine/*` and `src/storage/saveStore.ts`. Verified via `npm.cmd test` (`tests/engine.test.ts`: 24/24 passed; `tests/e2e.test.ts`: 2/2 passed) and `npm.cmd run build` (0 TypeScript errors).
