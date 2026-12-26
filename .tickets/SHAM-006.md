# SHAM-006: Billing Cycle HUD Countdown, 3-Second Fading CS Delta Pop & Statement Stamp

- **Status:** Done
- **Owner Skill:** `ui-animator`
- **Branch:** `feature/SHAM-006-statement-hud-feedback` (branched from `develop`, merged into `develop`)
- **Depends On:** `SHAM-003`, `SHAM-005`

## Goal

Add crisp `640×360` pixel-art statement close feedback to the HUD: a compact top-rail Billing Cycle countdown bar, a 3-second fading inline `+N`/`-N` Credit Score delta pop keyed to each closed cycle, and a brief non-blocking pixel-art Statement Stamp showing Utilization %, Balance Scale, and Luck status.

## Acceptance Criteria

- [x] Preserves strict `640×360` pixel-art aesthetic, integer scaling, `0px` border-radius, crisp `#1a1618` borders, hard pixel shadows, and retro desk palette.
- [x] Compact Billing Cycle countdown bar (`CYCLE N [8 pixel pips] Xs`) added to the `22px` top HUD rail without wrapping or overflow.
- [x] Inline pixel-art Credit Score delta pop renders next to the Credit Score counter in crisp pixel green (`+N`) or pixel red (`-N`), stays visible for 3 seconds then smoothly fades out, re-triggers cleanly via `key={cycleNumber}`, and hides when `finalDelta === 0`.
- [x] Framer Motion timing/easing parameters (`csDeltaPopVariants`, `statementStampVariants`) commented in plain English in `src/styles/animations.ts`.
- [x] Brief non-blocking `StatementStamp` displays closed cycle number, reason, Utilization %, Balance Scale, Luck trigger/multiplier, and final CS delta without flashing stale saved statements on page reload.
- [x] `npm test` and `npm run build` pass cleanly.

## Technical Notes

- Added `src/components/StatementStamp.tsx` and updated `src/components/ReceiptHud.tsx`, `src/App.tsx`, `src/styles/animations.ts`, and `src/index.css`.

## QA Sign-Off

- [x] Acceptance criteria verified (`commit 7c4fc2f`)
- [x] Branch merged cleanly into `develop` (never `master`)
- **Notes:** `npm.cmd test` passed `39/39`; `npm.cmd run build` succeeded with 0 errors.
