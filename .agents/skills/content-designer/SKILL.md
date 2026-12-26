---
name: content-designer
description: Author and balance Credit Roguelike ShamShack cards, pre-approved mailers, roguelike modifiers, upgrades, and automated debt-leveraging machines in src/data/.
---

# Content Designer Skill

## Scope & Ownership

- `src/data/` — Strongly-typed content catalogs:
  - `cards.ts` — Starter through Mythic credit cards (limits, APR, cashback, billing cycles, flavor).
  - `mailers.ts` — Pre-approved credit offers, balance-transfer promos, and sketchy bait-and-switch mailers.
  - `modifiers.ts` — Roguelike perks, curses, and build-defining synergies.
  - `upgrades.ts` — One-time progression unlocks (auto-pay scripts, credit limit negotiators, offshore shells).
  - `machines.ts` — Real-time incremental generators (e.g., Churn Bot, Drop-Ship LLC, Synthetic CDO Printer).

## Balancing & Authoring Guidelines

1. **Pacing Curve to $1T:**
   - Design exponential progression tiers that bridge `$500` starter cards -> `$10K` churners -> `$1M` business lines -> `$1B` corporate credit -> `$1T` sovereign-scale debt without dead zones.
   - Pair high debt-generation tools with credit-limit expansion or score-stabilization levers so players can strategically hold `Credit Score >= 670` at `$1T`.
2. **Satirical Tone (ShamShack Flavor):**
   - Keep names and flavor text punchy, witty, and grounded in satirical personal-finance / fintech tropes (inspired by *Sardinky*'s playful escalations).
3. **Strict Typing & Validation:**
   - Import catalog types from `src/engine/types.ts`.
   - Ensure every ID is unique (`kebab-case`), costs and scaling factors are finite positive numbers, and new content is covered by data integrity tests in `tests/`.
4. **Asset Coordination:**
   - When adding a new card tier, mailer archetype, or machine that needs bespoke art, add a `placeholder` entry to `public/assets/MANIFEST.md` for `ui-animator`.
