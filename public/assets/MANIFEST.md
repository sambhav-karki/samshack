# Credit Sim: ShamShack — 2D Pixel Art & Asset Manifest

Visual Direction: Tactile pixel-art desktop/countertop game (*Papers, Please*, *Sardinky*, *Balatro*, *Inscryption*).
- **Virtual Base Resolution:** `640 × 360` (16:9), integer-scaled (`1×`, `2×`, `3×`, `4×`, `6×`) with `image-rendering: pixelated; image-rendering: crisp-edges;`.
- **Grid Rule:** Every sprite and 9-slice frame is a strict multiple of **8 or 16 pixels** with `0px` CSS `border-radius`.
- **No Pure Black / Pure White:** Never use `#000000` or `#ffffff`. Darkest ink is `#1a1618`; lightest paper is `#ece4d2`.

---

## Folder Layout

```
public/assets/
├── MANIFEST.md
├── cards/        # Credit cards (96x60 primary PNGs; auto-scaled to 64x40 compact wallet)
├── mailers/      # Manila envelopes & promo mailers (64x48)
├── machines/     # Countertop debt contraptions (32x32 or 48x48)
├── ui/           # 9-slice pixel frames, receipt edge, swipe slot (multiples of 8/16)
├── icons/        # Trolley item icons, stamps, coins, bureau pips (16x16 or 32x32)
└── sfx/          # Optional crisp retro audio (swipe, flip, stamp, cash register)
```

---

## Credit Card Sprite Specification (`src/components/CardSprite.tsx`)

All credit cards in the UI are rendered through the isolated `<CardSprite />` component. Dropping a custom PNG at `public/assets/cards/<card-id>.png` automatically replaces the pixel-CSS fallback across both the desk terminal and the `CARDS` wallet drawer.

### Exact Pixel Dimensions

| Variant | Prop (`size`) | Canvas (px) | Aspect | Border | Usage |
| --- | --- | --- | --- | --- | --- |
| Primary Card Sprite | `'standard'` | `96 × 60` | `8:5` | `2px solid #1a1618` (outer) | Countertop Pay Terminal (`src/components/PayTerminal.tsx`) |
| Compact Wallet Sprite | `'compact'` | `64 × 40` | `8:5` | `2px solid #1a1618` (outer) | `CARDS` Folder Drawer (`src/components/DeskDrawers.tsx`) |

> **Authoring Tip:** Export each card PNG at **`96 × 60` px** (exact `1×` virtual pixels, nearest-neighbor, no anti-aliasing, `1px` or `2px` `#1a1618` outer pixel outline optional—component draws the `2px solid #1a1618` frame). For ultra-crisp compact rendering, the component renders the same PNG at `64 × 40` with `image-rendering: pixelated`.

### Safe Overlay Zones (for `96 × 60` PNGs)

When `<CardSprite />` displays a custom PNG, keep important artwork centered/balanced and respect these safe bands if optional overlays or selection badges are drawn:

| Zone | Bounds on `96 × 60` | Bounds on `64 × 40` | Notes |
| --- | --- | --- | --- |
| Outer Safe Margin | `4px` inset (`x: 4..92, y: 4..56`) | `3px` inset (`x: 3..61, y: 3..37`) | Avoid critical text touching the `2px` `#1a1618` border |
| Top Banner / Issuer | `x: 4..92, y: 4..16` | `x: 3..61, y: 3..12` | Card tier strip / `shortName` band |
| EMV Pixel Chip | `x: 8..24, y: 20..32` (`16 × 12`) | `x: 5..17, y: 14..22` (`12 × 8`) | Classic metallic chip anchor (left-middle) |
| Emblem / Foil Art | `x: 30..88, y: 18..42` | `x: 20..58, y: 13..28` | Main recognizable pixel art motif / crest |
| Bottom Limit / Util Bar | `x: 4..92, y: 46..56` | `x: 3..61, y: 30..37` | Utilization strip / active indicator clearance |

---

## Master Hex Color Palette

### 1. Desk & UI Surface Palette

| Token | Hex | Role |
| --- | --- | --- |
| `--ink` | `#1a1618` | Ink black outlines, `1px`/`2px` borders, hard `2px 2px 0px` shadows, dark text |
| `--desk-void` | `#141113` | Outer viewport letterbox background |
| `--desk-wood` | `#4b3224` | Worn desktop wood rail & frame |
| `--desk-wood-dark` | `#332016` | Recessed counter rail, folder bar, conveyor trough |
| `--desk-wood-hi` | `#664531` | Wood bevel highlight |
| `--desk-green` | `#2c4a3e` | Faded banker's green desk mat |
| `--desk-green-dark` | `#20372e` | Recessed LCD screen, empty flip slots, progress tracks |
| `--desk-green-line` | `#375c4d` | `16×16` desk mat cutting grid lines |
| `--manila` | `#e3cfa6` | Warm manila folder tabs, bureau box, drawer pages |
| `--manila-shade` | `#c7ae7e` | Inactive tabs, secondary paper fill |
| `--manila-dark` | `#9c8256` | Dashed ink dividers, muted paper borders |
| `--receipt` | `#ece4d2` | Bruised thermal receipt paper, lightest text on dark surfaces |
| `--receipt-shade` | `#d5cab2` | Receipt bar tracks & alternate rows |
| `--oxblood` | `#8c2626` | Debt totals, delinquency, high-util danger, stamps |
| `--oxblood-hi` | `#a83333` | Critical utilization alerts, destructive hover |
| `--brass` | `#c99738` | Primary action buttons, EMV chips, brand plaque, Fair tier |
| `--brass-dark` | `#8c631c` | Pressed brass bevels, rare border accents |
| `--brass-hi` | `#e0b55a` | Cash counter, 670 Good+ bureau notch, bright gold highlights |
| `--bureau-good` | `#3c7a47` | Sweet-spot utilization (`1%–14%`), Good+ score, positive flips |
| `--terminal-body` | `#bdb49f` | Chunky retro countertop payment terminal casing |
| `--terminal-shade` | `#8f8673` | Terminal recessed trim & keypad shadows |

### 2. Credit Card `paletteKey` Hex Table (Matches `src/data/cards.ts`)

| `paletteKey` | Card ID | Base Fill | Highlight / Stripe | Shade | Chip / Accent | Text |
| --- | --- | --- | --- | --- | --- | --- |
| `builder` | `shamshack-credit-builder` | `#7c6d5c` | `#9a8874` | `#5c5043` | `#c99738` | `#ece4d2` |
| `corner` | `corner-store-secured` | `#3f5e4d` | `#e3cfa6` | `#2a4034` | `#c99738` | `#ece4d2` |
| `bronze` | `bronze-hustle-cash` | `#8a5636` | `#b3764b` | `#613a23` | `#e0b55a` | `#ece4d2` |
| `gold` | `subprime-gold-churner` | `#b8892c` | `#e0b55a` | `#855f19` | `#8c2626` | `#1a1618` |
| `platinum` | `platinum-shell-corp` | `#8b8d87` | `#b5b5ab` | `#62645f` | `#2c4a3e` | `#1a1618` |
| `obsidian` | `obsidian-leverage-line` | `#292428` | `#423a40` | `#1d191c` | `#c99738` | `#e3cfa6` |
| `syndicate` | `hedge-syndicate-black` | `#241d21` | `#8c2626` | `#1a1618` | `#a83333` | `#ece4d2` |
| `sovereign` | `mythic-sovereign-credit` | `#592127` | `#c99738` | `#3b1419` | `#e0b55a` | `#ece4d2` |

### 3. Item Rarity Accent Hexes (Trolley & Flip Tray)

| Rarity | Border / Strip Hex | Tag Fill | Tag Text |
| --- | --- | --- | --- |
| `common` | `#9c8256` | `#c7ae7e` | `#1a1618` |
| `uncommon` | `#3c7a47` | `#2c4a3e` | `#ece4d2` |
| `rare` | `#c99738` | `#8c631c` | `#ece4d2` |
| `epic` | `#8c2626` | `#592127` | `#ece4d2` |
| `legendary` | `#e0b55a` | `#1a1618` | `#e0b55a` |

---

## Asset Inventory

| Asset ID | Category | Path | Dimensions (px) | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `card-shamshack-credit-builder` | Cards | `public/assets/cards/shamshack-credit-builder.png` | `96x60` | `placeholder` | `builder` palette — matte scuffed starter card ($100 limit) |
| `card-corner-store-secured` | Cards | `public/assets/cards/corner-store-secured.png` | `96x60` | `placeholder` | `corner` palette — Bodega Bancorp secured card ($500 limit) |
| `card-bronze-hustle-cash` | Cards | `public/assets/cards/bronze-hustle-cash.png` | `96x60` | `placeholder` | `bronze` palette — dithered copper-bronze card ($2.5K limit) |
| `card-subprime-gold-churner` | Cards | `public/assets/cards/subprime-gold-churner.png` | `96x60` | `placeholder` | `gold` palette — dithered brass-gold churner ($25K limit) |
| `card-platinum-shell-corp` | Cards | `public/assets/cards/platinum-shell-corp.png` | `96x60` | `placeholder` | `platinum` palette — brushed pewter corporate card ($500K limit) |
| `card-obsidian-leverage-line` | Cards | `public/assets/cards/obsidian-leverage-line.png` | `96x60` | `placeholder` | `obsidian` palette — matte charcoal card with brass trim ($25M limit) |
| `card-hedge-syndicate-black` | Cards | `public/assets/cards/hedge-syndicate-black.png` | `96x60` | `placeholder` | `syndicate` palette — dark ink syndicate line with oxblood seal ($5B limit) |
| `card-mythic-sovereign-credit` | Cards | `public/assets/cards/mythic-sovereign-credit.png` | `96x60` | `placeholder` | `sovereign` palette — burgundy & brass sovereign seal card ($2T limit) |
| `ui-trolley-belt` | UI | `public/assets/ui/trolley-belt.png` | `448x82` | `placeholder` | Horizontal sidescrolling conveyor track frame |
| `ui-swipe-terminal` | UI | `public/assets/ui/swipe-terminal.png` | `128x48` | `placeholder` | Chunky beige/brass magstripe swipe terminal |
| `ui-9slice-manila` | UI | `public/assets/ui/9slice-manila.png` | `24x24` | `placeholder` | 8px 9-slice manila folder border (`0px` radius) |
| `ui-9slice-receipt` | UI | `public/assets/ui/9slice-receipt.png` | `24x24` | `placeholder` | 8px 9-slice thermal receipt edge |
| `icon-stamp-approved` | Icons | `public/assets/icons/stamp-approved.png` | `32x32` | `placeholder` | Oxblood / green ink win & approval stamp |
| `icon-coin-brass` | Icons | `public/assets/icons/coin-brass.png` | `16x16` | `placeholder` | Cashback / cash pixel coin |
| `icon-bureau-alert` | Icons | `public/assets/icons/bureau-alert.png` | `16x16` | `placeholder` | Credit bureau warning sticker |

## Status Definitions

- `placeholder` — Rendered via crisp `0px`-radius pixel-CSS fallback matching the exact virtual grid size until hand-drawn pixel PNGs are exported.
- `ready` — Final pixel-art asset exists at the declared path and renders with `image-rendering: pixelated`.
