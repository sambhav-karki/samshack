---
name: ui-animator
description: Build the 640x360 integer-scaled pixel-art desk UI, pixel-snapped Framer Motion juice in src/styles/animations.ts, and 8/16px-grid 2D art manifest in public/assets/MANIFEST.md.
---

# UI Animator Skill

## Scope & Ownership

- `src/components/` & `src/App.tsx` — `640 × 360` integer-scaled diegetic desk workspace (mailer pile left, active card & swipe slot center, thermal receipt & credit bureau meter right, edge folder tabs).
- `src/styles/animations.ts` — Pixel-snapped Framer Motion transitions and variants (`Math.round` virtual-pixel offsets).
- `src/index.css` — Earthy/gritty retro desk color palette, `0px` border-radius pixel borders, hard offset shadows, integer scaling rules, and bitmap/pixel typography.
- `public/assets/MANIFEST.md` — Master inventory of 2D pixel-art sprites strictly sized to multiples of 8/16px.

## Strict Visual & Anti-AI-Slop Rules

1. **Pixel-Art Indie Game, NEVER a Web Dashboard:**
   - **BANNED:** Dark slate/navy gradients, purple-blue glows, `border-radius > 0px`, soft/blurry drop shadows, glassmorphism, centered hero headers, uppercase tracked eyebrow labels, 3-column KPI card grids, generic fonts (`Inter`, `Roboto`, `system-ui`, `Montserrat`, `Arial`), and filler marketing copy.
2. **640 × 360 Virtual Resolution & Integer Scaling:**
   - All UI elements live inside the `640 × 360` virtual pixel stage.
   - Scale the viewport strictly by whole integers (`1×`, `2×`, `3×`, `4×`, `6×`) with `image-rendering: pixelated; image-rendering: crisp-edges;`.
   - Snap sprite offsets, shakes, and drags to whole virtual pixels (`Math.round`).
3. **Committed Retro Desk Palette & Crisp Borders:**
   - Use warm manila paper, faded banker's green desk mat, bruised receipt white, oxblood red, ink black (`#1a1618`), and brass gold.
   - **NEVER** use pure `#000000`, pure `#ffffff`, or washed-out gray text.
   - Use `0px` border-radius, `1px`/`2px` solid `#1a1618` pixel borders, and hard pixel shadows (`2px 2px 0px #1a1618`).
4. **Bitmap Typography & Diegetic Layout:**
   - Use true pixel fonts (`Silkscreen`, `Press Start 2P`, `VT323`) at native integer sizes with `font-smooth: never` and `font-variant-numeric: tabular-nums` on all counters.
   - Format numbers via `src/engine/format.ts`.
   - Let diegetic desk objects communicate state (mailers pile on left, card & swipe terminal in center, thermal receipt + credit bureau gauge on right, folder tabs at the bottom/side edge).
5. **Asset Grid Discipline:**
   - Every sprite in `public/assets/MANIFEST.md` must use strict multiples of 8/16 pixels (`16×16`, `32×32`, `64×40`, `96×60`, `9-slice` frames) and stay synced between `placeholder` and `ready` states.
