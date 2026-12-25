# SHAM-003: Interactive HUD, Card Wallet & Framer Motion Juice

- **Status:** Backlog
- **Owner Skill:** `ui-animator`
- **Branch:** `feature/SHAM-003-hud-and-wallet-ui` (branched from `develop`)
- **Depends On:** `SHAM-001`, `SHAM-002`

## Goal

Build the main playable React interface for Credit Sim: ShamShack with tactile Framer Motion animations inspired by *Sardinky*, displaying real-time debt progress toward `$1T`, Credit Score vs. the `670` threshold, utilization warnings, and an interactive credit card wallet.

## Acceptance Criteria

- [ ] Real-time loop drives `tickGame` smoothly via `requestAnimationFrame` with pause/resume support.
- [ ] Top HUD displays **Total Debt** (with progress bar to `$1T`), **Credit Score** (with tier badge and `670` Good+ marker), **Utilization %**, **Cash**, and **Debt/sec** using `src/engine/format.ts`.
- [ ] Card Wallet renders active credit cards with live balance/limit bars, billing cycle countdown rings/bars, and tactile **Charge** and **Pay** buttons.
- [ ] Framer Motion animations from `src/styles/animations.ts` provide spring pops on charge/payment, warning shake on over-limit/score drop, and celebratory modal on reaching `$1T` with `Score >= 670`.
- [ ] Responsive desktop/tablet layout with crisp typography and high contrast.
- [ ] `npm test` and `npm run build` pass cleanly.

## Technical Notes

- Keep simulation state transitions inside `src/engine/`; React components dispatch pure actions and render derived `GameStats`.
- Reference asset slots from `public/assets/MANIFEST.md` with clean CSS/SVG fallbacks for `placeholder` art.

## QA Sign-Off

- [ ] Acceptance criteria verified
- [ ] Branch merged cleanly into `develop` (never `master`)
- **Notes:** _Pending_
