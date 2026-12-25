# Credit Sim: ShamShack — 2D Art & Asset Manifest

Visual Direction: Tactile retro-fintech stationery & satirical banking memorabilia inspired by *Sardinky* — crisp 2D vector/illustrated cards, glossy metallic foils, loud pre-approved junk mailers, chunky desk machines, and expressive status icons.

## Folder Layout

```
public/assets/
├── MANIFEST.md
├── cards/        # Credit card faceplates (16:10 aspect, SVG or 640x400 PNG)
├── mailers/      # Junk mail envelopes & promo stamps (512x320)
├── machines/     # Desk gadgets & automated debt contraptions (256x256)
├── icons/        # HUD glyphs, credit gauge emblems, warning badges (64x64)
└── sfx/          # Optional tactile micro-audio (swipe, stamp, shred, cha-ching)
```

## Asset Inventory

| Asset ID | Category | Path | Dimensions | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `card-starter-sham` | Cards | `public/assets/cards/starter-sham.svg` | `640x400` | `placeholder` | Matte plastic starter card ("ShamShack Secured-ish") |
| `card-gold-churn` | Cards | `public/assets/cards/gold-churn.svg` | `640x400` | `placeholder` | Brushed gold foil card for mid-early tier |
| `card-platinum-shell` | Cards | `public/assets/cards/platinum-shell.svg` | `640x400` | `placeholder` | Metallic platinum corporate card |
| `card-obsidian-leverage` | Cards | `public/assets/cards/obsidian-leverage.svg` | `640x400` | `placeholder` | Matte black high-limit card with holographic chip |
| `card-mythic-sovereign` | Cards | `public/assets/cards/mythic-sovereign.svg` | `640x400` | `placeholder` | Iridescent trillion-scale sovereign credit line |
| `mailer-preapproved` | Mailers | `public/assets/mailers/preapproved-envelope.svg` | `512x320` | `placeholder` | Red-stamped "PRE-APPROVED!" junk mailer |
| `mailer-balance-transfer` | Mailers | `public/assets/mailers/balance-transfer.svg` | `512x320` | `placeholder` | Perforated 0% APR promo check mailer |
| `machine-churn-bot` | Machines | `public/assets/machines/churn-bot.svg` | `256x256` | `placeholder` | Desk card-swiper contraption |
| `machine-llc-printer` | Machines | `public/assets/machines/llc-printer.svg` | `256x256` | `placeholder` | Chugging dot-matrix shell company printer |
| `machine-cdo-press` | Machines | `public/assets/machines/cdo-press.svg` | `256x256` | `placeholder` | Industrial synthetic debt press |
| `icon-credit-gauge` | Icons | `public/assets/icons/credit-gauge.svg` | `64x64` | `placeholder` | 300–850 semicircular score dial with 670 marker |
| `icon-shredder` | Icons | `public/assets/icons/shredder.svg` | `64x64` | `placeholder` | Mailer dismiss / shredder icon |

## Status Definitions

- `placeholder` — Rendered via styled CSS/inline SVG fallback until bespoke 2D art is exported.
- `ready` — Final optimized asset exists at the declared path and is verified in the UI.
