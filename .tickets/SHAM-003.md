# SHAM-003: 640x360 Pixel-Art Trolley Desk, Isolated CardSprite & Drawers UI

- **Status:** Done
- **Owner Skill:** `ui-animator`
- **Branch:** `feature/SHAM-003-trolley-card-pixel-ui` (branched from `develop`, merged at `acfb47b`)
- **Depends On:** `SHAM-001`, `SHAM-002`

## Goal

Build the playable `640 × 360` integer-scaled pixel-art desk interface for Credit Roguelike: ShamShack (*Papers, Please* / *Sardinky* / *Balatro* feel) featuring the sidescrolling Trolley Tray, Flip Tray, countertop Pay Terminal with isolated `<CardSprite />`, live Thermal Receipt + Credit Bureau HUD, edge-tabbed Manila Folder Drawers (`CARDS` / `UPGRADES` / `PERKS`), auto-save integration, and the diegetic Win Stamp overlay.

## Acceptance Criteria

- [x] Viewport locks to exact `640 × 360` virtual pixels (`22px` top rail + `312px` desk mat + `22px` folder bar + `4px` border) with strict whole-integer scaling (`1×`, `2×`, `3×`, `4×`, `6×`), `image-rendering: pixelated; image-rendering: crisp-edges;`, `0px` border-radius, hard pixel drop shadows, and bitmap fonts (`Silkscreen`, `VT323`, `tabular-nums`).
- [x] Strict Anti-AI-Slop compliance verified: earthy retro desk palette (`#1a1618` ink, `#2c4a3e` banker's green, `#e3cfa6` manila, `#ece4d2` receipt, `#8c2626` oxblood, `#c99738` brass); zero `#000000`, zero `#ffffff`, zero SaaS gradients/glassmorphism/generic web fonts.
- [x] Isolated `src/components/CardSprite.tsx` renders all credit cards referencing `/assets/cards/<card-id>.png` at exact `96×60` (`standard`) and `64×40` (`compact`) dimensions with clean pixel-art CSS fallbacks matching `public/assets/MANIFEST.md`.
- [x] `TrolleyTray.tsx` renders the `448px`-wide sidescrolling conveyor snapped to whole pixels (`Math.round`), rarity bars, cost/flip/perk tags, and click-to-buy on the active card.
- [x] `FlipTray.tsx` renders the 12-slot inventory grid with individual click-to-flip, `FLIP ALL`, effective multiplier / Auto-Flipper badge, and exact `ItemBaseValue * SellPower * PerkMultipliers` payout previews.
- [x] `PayTerminal.tsx` renders the active `96×60` `<CardSprite />`, balance/limit/utilization/billing-cycle bars, card switcher, and `MIN` / `SWEET 8%` / `CUSTOM` payment controls.
- [x] `ReceiptHud.tsx` displays Total Debt + `$1T` progress bar, Utilization % + zone stamp, Sell Power, 2-line activity log, and Credit Bureau meter (`200–850`) with `670+ GOOD` win notch and live CS/sec rate.
- [x] `DeskDrawers.tsx` & `App.tsx` wire `DESK` / `CARDS` (with `+N` unlock alert badge) / `UPGRADES` / `PERKS` folder tabs, `requestAnimationFrame` real-time tick loop with `PAUSE`/`PLAY`, `NEW` run reset, 5-second + action-triggered `saveStore` auto-save, and the pixel-snapped Framer Motion Win Stamp overlay (`$1T` debt + `CS >= 670`).
- [x] `npm.cmd test` and `npm.cmd run build` pass cleanly.

## Technical Notes

- All Framer Motion drawer and win-stamp transforms use `pixelTransformTemplate` from `src/styles/animations.ts` to snap offsets to whole virtual pixels.
- QA polish applied on `SHAM-004`: added high-contrast `bandText` (`#e3cfa6` / `#ece4d2`) on dark-header `obsidian` and `syndicate` placeholder cards in `CardSprite.tsx`.

## QA Sign-Off

- [x] Acceptance criteria verified
- [x] Branch merged cleanly into `develop` (never `master`) — commit `acfb47b`
- **Notes:** Audited `src/components/*`, `src/App.tsx`, `src/index.css`, `src/styles/animations.ts`, `index.html`, and `public/assets/MANIFEST.md`. Confirmed pixel-exact `640×360` geometry, zero banned CSS/font/color patterns, and clean production bundle via `npm.cmd run build`.
