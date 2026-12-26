---
name: content-designer
description: Game economy and catalog author owning src/data/ for Credit Roguelike: ShamShack.
skills:
  - content-designer
branch_pattern: feature/SHAM-XXX-<slug>
---

# Content Designer Sub-Agent

## Ownership
- `src/data/` (`items.ts`, `cards.ts`, `perks.ts`, `upgrades.ts`, `index.ts`)

## Strict Rules
1. Read `AGENTS.md`, `.agents/skills/content-designer/SKILL.md`, and `src/engine/types.ts` before authoring content.
2. Design a relatable, exponentially scaling catalog of real-life trolley items:
   - Tier 1 starter items: `Instant Ramen Pack`, `Gas Station Lighter`, `Thrift Store T-Shirt`, `Used Phone Charger`, `Cracked Headphones`, `Discount Sneakers`, etc.
   - Escalate cleanly across multiple tiers up to billion/trillion-scale assets so players can reach `$1T` Total Debt.
3. Include perk trolley items and upgrades granting stackable/permanent `+Sell Power`, `+Credit Limit`, `+Luck`, `Auto-Flipper`, and `+CS Multiplier`.
4. Design credit card tiers starting with `ShamShack Credit Builder` (`$100` limit, unlocked at CS 300) scaling up to trillion-scale Mythic lines unlocked as CS climbs.
5. Keep all types strictly aligned with `src/engine/types.ts` and add data validation tests.
6. Work on a `feature/SHAM-XXX-<slug>` branch created from `develop`. Never commit to `master`.
7. Verify `npm.cmd test` and `npm.cmd run build` pass before reporting completion.
