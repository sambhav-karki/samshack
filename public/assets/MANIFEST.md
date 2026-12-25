# Credit Sim: ShamShack — 2D Pixel Art & Asset Manifest

Visual Direction: Tactile pixel-art desktop/countertop game (*Papers, Please*, *Sardinky*, *Balatro*, *Inscryption*).
- **Virtual Base Resolution:** `640 × 360` (16:9), integer-scaled (`2×`, `3×`, `4×`, `6×`) with `image-rendering: pixelated`.
- **Grid Rule:** Every sprite and 9-slice frame is a strict multiple of **8 or 16 pixels** with `0px` CSS border-radius.
- **Palette:** Warm manila (`#e3cfa6`), faded banker's green (`#2c4a3e`), bruised receipt white (`#ece4d2`), oxblood red (`#8c2626`), ink black (`#1a1618`), brass gold (`#c99738`). No pure `#000000` or `#ffffff`.

## Folder Layout

```
public/assets/
├── MANIFEST.md
├── cards/        # Credit cards (96x60 or 64x40 pixel art PNGs)
├── mailers/      # Manila envelopes & promo mailers (64x48)
├── machines/     # Countertop debt contraptions (32x32 or 48x48)
├── ui/           # 9-slice pixel frames, receipt edge, swipe slot (multiples of 8/16)
├── icons/        # Stamps, coins, stickers, bureau pips (16x16 or 32x32)
└── sfx/          # Optional crisp retro audio (swipe, stamp, shred, receipt print)
```

## Asset Inventory

| Asset ID | Category | Path | Dimensions (px) | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `card-shamshack-credit-builder` | Cards | `public/assets/cards/shamshack-credit-builder.png` | `96x60` | `placeholder` | Matte scuffed starter card ($100 limit), pixel chip & embossed digits |
| `card-corner-store-secured` | Cards | `public/assets/cards/corner-store-secured.png` | `96x60` | `placeholder` | Bodega Bancorp secured card ($500 limit), warm manila stripe |
| `card-bronze-hustle-cash` | Cards | `public/assets/cards/bronze-hustle-cash.png` | `96x60` | `placeholder` | Dithered copper-bronze cashback card ($2.5K limit) |
| `card-subprime-gold-churner` | Cards | `public/assets/cards/subprime-gold-churner.png` | `96x60` | `placeholder` | Dithered brass-gold churner card ($25K limit) |
| `card-platinum-shell-corp` | Cards | `public/assets/cards/platinum-shell-corp.png` | `96x60` | `placeholder` | Cool pewter/steel corporate card ($500K limit) |
| `card-obsidian-leverage-line` | Cards | `public/assets/cards/obsidian-leverage-line.png` | `96x60` | `placeholder` | Ink-black high-limit card with brass trim ($25M limit) |
| `card-hedge-syndicate-black` | Cards | `public/assets/cards/hedge-syndicate-black.png` | `96x60` | `placeholder` | Heavy matte black syndicate line with oxblood seal ($5B limit) |
| `card-mythic-sovereign-credit` | Cards | `public/assets/cards/mythic-sovereign-credit.png` | `96x60` | `placeholder` | Trillion-scale sovereign seal card ($2T limit) |
| `card-mini-thumb` | Cards | `public/assets/cards/mini-thumb.png` | `64x40` | `placeholder` | Compact wallet stack card variant |
| `mailer-preapproved` | Mailers | `public/assets/mailers/preapproved.png` | `64x48` | `placeholder` | Manila envelope with oxblood stamp |
| `mailer-balance-transfer` | Mailers | `public/assets/mailers/balance-transfer.png` | `64x48` | `placeholder` | Perforated 0% promo slip |
| `machine-churn-bot` | Machines | `public/assets/machines/churn-bot.png` | `32x32` | `placeholder` | Mechanical desktop card swiper |
| `machine-llc-printer` | Machines | `public/assets/machines/llc-printer.png` | `32x32` | `placeholder` | Dot-matrix shell LLC printer |
| `machine-cdo-press` | Machines | `public/assets/machines/cdo-press.png` | `48x48` | `placeholder` | Countertop synthetic debt press |
| `ui-swipe-terminal` | UI | `public/assets/ui/swipe-terminal.png` | `128x48` | `placeholder` | Chunky beige/brass magstripe swipe terminal |
| `ui-9slice-manila` | UI | `public/assets/ui/9slice-manila.png` | `24x24` | `placeholder` | 8px 9-slice manila folder border (`0px` radius) |
| `ui-9slice-receipt` | UI | `public/assets/ui/9slice-receipt.png` | `24x24` | `placeholder` | 8px 9-slice thermal receipt edge |
| `icon-stamp-approved` | Icons | `public/assets/icons/stamp-approved.png` | `32x32` | `placeholder` | Oxblood / green ink stamp |
| `icon-coin-brass` | Icons | `public/assets/icons/coin-brass.png` | `16x16` | `placeholder` | Cashback / cash pixel coin |
| `icon-shredder` | Icons | `public/assets/icons/shredder.png` | `16x16` | `placeholder` | Mailer shred icon |
| `icon-bureau-alert` | Icons | `public/assets/icons/bureau-alert.png` | `16x16` | `placeholder` | Credit bureau warning sticker |

## Status Definitions

- `placeholder` — Rendered via crisp `0px`-radius pixel-CSS fallback matching the exact virtual grid size until hand-drawn pixel PNGs are exported.
- `ready` — Final pixel-art asset exists at the declared path and renders with `image-rendering: pixelated`.
