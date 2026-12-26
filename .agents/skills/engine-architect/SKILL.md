---
name: engine-architect
description: Build and maintain the pure TypeScript real-time simulation loop, credit utilization and score math, seeded RNG, save schema, and Vitest test suite in src/engine/, src/storage/, and tests/.
---

# Engine Architect Skill

## Scope & Ownership

- `src/engine/` — Pure TypeScript game state, fixed/clamped `dt` tick loop, interest accrual, minimum payment cycles, credit utilization math, credit score calculation, win/loss detection, number formatting, and seeded PRNG.
- `src/storage/` — Versioned `localStorage` persistence and migrations (`saveStore.ts`).
- `tests/` — Vitest unit and simulation tests (`*.test.ts`).

## Design Principles

1. **Zero UI Dependencies:** Never import `react`, `framer-motion`, or browser DOM APIs inside `src/engine/`.
2. **Deterministic Simulation:**
   - Use `SeededRng` from `src/engine/rng.ts` instead of `Math.random()`.
   - Clamp tick delta `dt` (e.g., max `0.25s` per step or sub-stepping) so background tabs never explode interest or skip billing cycles unfairly.
3. **Credit & Utilization Math:**
   - `utilization = totalCreditLimit > 0 ? totalDebt / totalCreditLimit : 0`.
   - Model utilization brackets cleanly (`<= 10%` optimal boost, `<= 30%` healthy, `30–70%` mild drag, `> 70%` heavy penalty, `> 100%` over-limit penalty).
   - Clamp Credit Score strictly within `[300, 850]`.
   - Win check triggers immediately when `totalDebt >= 1_000_000_000_000` ($1T) **and** `creditScore >= 670`.
4. **Test-Driven Verification:**
   - Every new engine mechanic must include deterministic Vitest coverage in `tests/` testing normal behavior, edge cases (zero limits, over-limit, $1T boundary, score=669 vs 670), and multi-second simulated runs.
   - Always run `npm test` and `npm run build` before finishing a ticket.
