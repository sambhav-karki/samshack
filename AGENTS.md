# AGENTS.md — Credit Roguelike: ShamShack

## Project Overview

**Credit Roguelike: ShamShack** is a real-time incremental roguelike inspired by *Sardinky*, built as a **pixel-art indie game** (*Papers, Please*, *Sardinky*, *Balatro*, *Inscryption* in pixel art). Players open increasingly absurd lines of credit, juggle utilization ratios and billing cycles, accept sketchy pre-approved mailers, deploy automated debt-leveraging machines, and stack roguelike modifiers to scale from a single starter card to systemic financial scale.

### Core Win & Loss Rules

- **Win Condition:** Reach **$1,000,000,000,000 ($1T)** in **Total Debt** while maintaining a **Credit Score >= 670 (Good+)**.
- **Score Floor & Risk:** Credit Score spans `300–850` (Poor `< 580`, Fair `580–669`, Good `670–739`, Very Good `740–799`, Exceptional `800–850`). High utilization spikes, missed minimum payments, and predatory hard pulls erode your score; timely payments, credit limit expansion, and synergy perks keep you eligible for higher-tier cards and the win check.
- **Real-Time Loop:** Simulation runs on deterministic delta-time ticks (`dt` in seconds, clamped to prevent tab-switch explosions) with pure TypeScript state transitions in `src/engine/`.
- **Roguelike Runs:** Each run uses a seeded PRNG (`src/engine/rng.ts`) so mailer drafts, modifier pools, and audits are reproducible and testable.

---

## Visual Direction & Anti-AI-Slop Rules (STRICT)

This is a **pixel-art indie game**, NOT a web dashboard or SaaS landing page. Every UI screen must look like a tactile, lived-in desktop/countertop game (*Papers, Please*, *Sardinky*, *Balatro*, *Inscryption* in pixel art).

### 1. Banned "AI Slop" Patterns (NEVER USE)
- **NO** dark slate/navy gradient backgrounds (`#0f172a` -> `#020617`) or purple-blue glows.
- **NO** rounded SaaS cards (`border-radius: 12px+`), soft drop shadows, glassmorphism, or frosted panels.
- **NO** centered hero headers, uppercase tracked eyebrow labels (`REAL-TIME INCREMENTAL ROGUELIKE`), or 3-column KPI/metric card grids.
- **NO** generic web fonts (`Inter`, `Roboto`, `system-ui`, `Montserrat`, `Arial`).
- **NO** filler marketing copy or unnecessary secondary labels/descriptions—let the layout and diegetic objects explain themselves.

### 2. Pixel Resolution & Integer Scaling (NON-NEGOTIABLE)
- **Virtual Base Resolution:** `640 × 360` (16:9). All UI, text, cards, and sprites live on this exact pixel grid so nothing renders at mismatched pixel sizes.
- **Integer Scaling Only:** Scale the game viewport by whole integers (`2×` = `1280×720`, `3×` = `1920×1080`, `4×` = `2560×1440`, `6×` = `3840×2160`) with `image-rendering: pixelated; image-rendering: crisp-edges;`. Never use bilinear smoothing.
- **Asset Grid Multiples:** All hand-drawn 2D sprites and UI frames in `public/assets/` must follow strict multiples of 8/16 pixels (e.g., `16×16` icons/stickers, `32×32` stamps/coins, `64×40` or `96×60` credit cards, `9-slice` pixel borders with `0px` CSS `border-radius`).
- **Grid Snapping:** Keep sprite positions and camera movement snapped to whole virtual pixels (`Math.round`).

### 3. Tactile Pixel UI & Color System
- **Flat, Committed Palette:** Use a tight, earthy/gritty retro palette (warm manila paper, faded banker's green desk mat, bruised receipt white, oxblood red, ink black `#1a1618`, brass gold)—NO pure `#000000` or pure `#ffffff`, and NO washed-out gray text.
- **Pixel Borders & Hard Shadows:** Use `0px` border radius, crisp `1px`/`2px` solid pixel borders (in virtual `640×360` space), and hard offset pixel drop shadows (`box-shadow: 2px 2px 0px #1a1618`) instead of blurry shadows.
- **Typography:** Use a true bitmap/pixel font (`Press Start 2P`, `Silkscreen`, `VT323`, or a custom pixel font rendered at its native integer size with `font-smooth: never`). Use `tabular-nums` for all debt, cash, and credit score counters.
- **Diegetic Layout:** Group gameplay directly on a desk/workspace (pile of mailers on the left, active card & swipe slot in the center, thermal receipt / credit bureau meter on the right, upgrade/automation tabs at the edge). Never wrap the screen in a "landing page card."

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
| `src/components/` & `src/App.tsx` | `640×360` integer-scaled pixel-art desk UI, mailer pile, card & swipe slot, thermal receipt, edge tabs | `ui-animator` |
| `src/styles/` | Pixel-snapped Framer Motion presets and variants | `ui-animator` |
| `public/assets/` | 8/16px-grid 2D pixel sprites and `MANIFEST.md` asset tracking | `ui-animator` |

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
