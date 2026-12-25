# SHAM-002: Starter Content Catalog (Cards, Mailers, Machines, Modifiers, Upgrades)

- **Status:** Backlog
- **Owner Skill:** `content-designer`
- **Branch:** `feature/SHAM-002-starter-content-catalog` (branched from `develop`)
- **Depends On:** `SHAM-001`

## Goal

Author the initial satirical, balanced content catalogs in `src/data/` so players have a complete progression curve from a `$500` starter card up to `$1T` systemic debt while juggling Credit Score.

## Acceptance Criteria

- [ ] `src/data/cards.ts` defines at least 6 credit cards spanning `Starter`, `Gold`, `Platinum`, `Obsidian`, and `Mythic` tiers with distinct credit limits, APRs, cashback rates, and billing cycles.
- [ ] `src/data/mailers.ts` defines at least 6 pre-approved mailer templates (limit boosts, 0% promo transfers, high-APR bait cards, instant cashback offers).
- [ ] `src/data/machines.ts` defines at least 5 real-time incremental machines (e.g., Balance Churner, Drop-Ship LLC, Shell Company Farm, Synthetic CDO Printer, Sovereign Liquidity Tap) with escalating costs and `debtPerSecond` / `cashPerSecond`.
- [ ] `src/data/modifiers.ts` defines at least 6 roguelike modifiers (`perk`, `curse`, `synergy`) that alter utilization brackets, interest rates, or cashback.
- [ ] `src/data/upgrades.ts` defines at least 5 one-time upgrades (e.g., Auto-Minimum Pay Script, Credit Line Negotiator, Hard-Pull Shield).
- [ ] All new visual entities are listed as `placeholder` entries in `public/assets/MANIFEST.md`.
- [ ] Data integrity tests verify unique IDs, positive finite numeric fields, and valid enum tiers (`npm test` + `npm run build` pass).

## Technical Notes

- Import all entity interfaces from `src/engine/types.ts`.
- Balance machine cost scaling (`1.15x–1.35x`) and card limit progression so `$1T` is reachable within a crisp roguelike run (~10–20 minutes of active play).

## QA Sign-Off

- [ ] Acceptance criteria verified
- [ ] Branch merged cleanly into `develop` (never `master`)
- **Notes:** _Pending_
