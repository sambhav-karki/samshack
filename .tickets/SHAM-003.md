# SHAM-003: Diegetic 640x360 Desk UI, Card Swipe Slot & Thermal Receipt HUD

- **Status:** Backlog
- **Owner Skill:** `ui-animator`
- **Branch:** `feature/SHAM-003-hud-and-wallet-ui` (branched from `develop`)
- **Depends On:** `SHAM-001`, `SHAM-002`

## Goal

Build the playable `640 × 360` integer-scaled pixel-art desk interface for Credit Sim: ShamShack (*Papers, Please* / *Sardinky* / *Balatro* feel) with pixel-snapped Framer Motion feedback, active card & swipe slot, and live thermal receipt + credit bureau meter.

## Acceptance Criteria

- [ ] Viewport locks to `640 × 360` virtual pixels with strict integer scaling (`1×`, `2×`, `3×`, `4×`, `6×`), `image-rendering: pixelated`, `0px` border-radius, hard `2px 2px 0px #1a1618` shadows, and bitmap/pixel typography.
- [ ] Strict Anti-AI-Slop compliance: earthy retro desk palette (banker's green mat, manila paper, bruised receipt white, oxblood red, ink `#1a1618`, brass gold); zero dark-navy gradients, rounded SaaS cards, glassmorphism, or filler copy.
- [ ] Real-time loop drives `tickGame` smoothly via `requestAnimationFrame` with pause/resume support.
- [ ] Right-side diegetic Thermal Receipt + Credit Bureau Meter displays **Total Debt** (progress toward `$1T`), **Credit Score** (with `670` Good+ notch), **Utilization %**, **Cash**, and **Debt/sec** via `src/engine/format.ts` (`tabular-nums`).
- [ ] Center desk renders active `96×60` pixel credit card(s), billing cycle bar, and tactile **SWIPE** (charge) / **PAY** controls over the swipe slot.
- [ ] Pixel-snapped Framer Motion transitions from `src/styles/animations.ts` provide card slam, receipt tick pop, score-drop shake, and a diegetic Win Stamp overlay when hitting `$1T` with `Score >= 670`.
- [ ] `npm test` and `npm run build` pass cleanly.

## Technical Notes

- Keep simulation state transitions inside `src/engine/`; React components dispatch pure actions and render derived `GameStats`.
- Snap all animation offsets to whole virtual pixels (`Math.round`).
- Reference 8/16px asset slots from `public/assets/MANIFEST.md`.

## QA Sign-Off

- [ ] Acceptance criteria verified
- [ ] Branch merged cleanly into `develop` (never `master`)
- **Notes:** _Pending_
