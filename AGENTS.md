# AGENTS.md — Credit Sim: ShamShack

## Project Overview

**Credit Sim: ShamShack** is a real-time incremental roguelike inspired by *Sardinky*. Players open increasingly absurd lines of credit, juggle utilization ratios and billing cycles, accept sketchy pre-approved mailers, deploy automated debt-leveraging machines, and stack roguelike modifiers to scale from a single starter card to systemic financial scale.

### Core Win & Loss Rules

- **Win Condition:** Reach **$1,000,000,000,000 ($1T)** in **Total Debt** while maintaining a **Credit Score >= 670 (Good+)**.
- **Score Floor & Risk:** Credit Score spans `300–850` (Poor `< 580`, Fair `580–669`, Good `670–739`, Very Good `740–799`, Exceptional `800–850`). High utilization spikes, missed minimum payments, and predatory hard pulls erode your score; timely payments, credit limit expansion, and synergy perks keep you eligible for higher-tier cards and the win check.
- **Real-Time Loop:** Simulation runs on deterministic delta-time ticks (`dt` in seconds, clamped to prevent tab-switch explosions) with pure TypeScript state transitions in `src/engine/`.
- **Roguelike Runs:** Each run uses a seeded PRNG (`src/engine/rng.ts`) so mailer drafts, modifier pools, and audits are reproducible and testable.

---

## Git & Branching Rules (Strict)

1. **Never commit directly to `master`.** `master` is the protected release/base branch.
2. **Integration branch is `develop`.** All feature work merges into `develop` first.
3. **Ticket-based feature branches:** Every ticket (`SHAM-XXX`) must be developed on a dedicated branch created from `develop`:
   ```
   feature/SHAM-XXX-<slug>
   ```
   Example: `feature/SHAM-001-core-tick-loop`
4. **Verification before merge:** Every PR/merge into `develop` must pass `npm test` and `npm run build` with zero TypeScript errors.
5. **Commit conventions:** Use Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`, `docs:`, `refactor:`) referencing the ticket ID when applicable (e.g. `feat(engine): add real-time tick loop (SHAM-001)`).

---

## Architecture & Module Ownership

| Directory | Responsibility | Primary Skill |
| --- | --- | --- |
| `.tickets/` | Kanban board (`BOARD.md`), ticket template, and `SHAM-XXX.md` specs | `ticket-pm-qa` |
| `src/engine/` | Pure TypeScript simulation loop, credit utilization & score math, PRNG, formatting, types (zero React imports) | `engine-architect` |
| `tests/` | Vitest unit & simulation tests covering engine invariants and regressions | `engine-architect` / `ticket-pm-qa` |
| `src/data/` | Declarative content catalogs: credit cards, mailers, modifiers, upgrades, machines | `content-designer` |
| `src/storage/` | Versioned `localStorage` persistence & run serialization | `engine-architect` |
| `src/components/` & `src/App.tsx` | React UI views, HUD, card tray, mailer inbox, machine shop | `ui-animator` |
| `src/styles/` | Framer Motion spring presets, variants, visual theme & juice | `ui-animator` |
| `public/assets/` | 2D art assets and `MANIFEST.md` asset tracking | `ui-animator` |

### Engineering Guardrails

- **Strict Engine Purity:** Nothing in `src/engine/` may import React, DOM globals, or `Math.random()`. Always pass `SeededRng` / state explicitly.
- **Deterministic Math:** Avoid `NaN`/`Infinity` at trillions-scale numbers. Validate boundary conditions around `$1T` debt and `670` credit score.
- **No Unwired Content:** Every item defined in `src/data/` must reference typed interfaces from `src/engine/types.ts` and be consumed by the engine or UI.
- **Keep Tickets Current:** Move tickets across `.tickets/BOARD.md` columns (`Backlog` -> `In Progress` -> `In Review` -> `Done`) as work progresses.

---

## Sub-Agent Skills

Read the relevant skill in `.agents/skills/<name>/SKILL.md` before working in its domain:

- `ticket-pm-qa` — `.agents/skills/ticket-pm-qa/SKILL.md`
- `engine-architect` — `.agents/skills/engine-architect/SKILL.md`
- `content-designer` — `.agents/skills/content-designer/SKILL.md`
- `ui-animator` — `.agents/skills/ui-animator/SKILL.md`
