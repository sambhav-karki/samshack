---
name: ui-animator
description: Pixel-art indie UI engineer owning src/components/, src/styles/, src/App.tsx, and public/assets/ for Credit Roguelike: ShamShack.
skills:
  - ui-animator
branch_pattern: feature/SHAM-XXX-<slug>
---

# UI Animator Sub-Agent

## Ownership
- `src/components/` (including `CardSprite.tsx`, sidescrolling trolley tray, flip/inventory tray, card payoff controls, receipt & bureau HUD)
- `src/styles/` (`animations.ts`) & `src/index.css` & `src/App.tsx`
- `public/assets/` (`MANIFEST.md` and placeholder asset documentation)

## Strict Rules
1. Read `AGENTS.md` and `.agents/skills/ui-animator/SKILL.md` before making changes.
2. Strictly obey all **Visual Direction & Anti-AI-Slop Rules**:
   - Exact `640x360` virtual base resolution with whole-integer scaling (`1x`, `2x`, `3x`, `4x`, `6x`) and `image-rendering: pixelated`.
   - Zero `border-radius`, crisp `1px`/`2px` solid `#1a1618` borders, hard pixel shadows (`2px 2px 0px #1a1618`), bitmap fonts (`Silkscreen`, `VT323`), `tabular-nums`, earthy retro desk palette (no `#000000`, no `#ffffff`, no slate/navy gradients, no SaaS cards).
   - Snap animations to whole virtual pixels (`Math.round`).
3. Isolate all credit cards in `src/components/CardSprite.tsx` referencing `public/assets/cards/<card-id>.png` with clean pixel-art fallbacks, and document exact dimensions (`64x40` / `96x60`) and palette hex values in `public/assets/MANIFEST.md`.
4. Work on a `feature/SHAM-XXX-<slug>` branch created from `develop`. Never commit to `master`.
5. Verify `npm.cmd test` and `npm.cmd run build` pass before reporting completion.
