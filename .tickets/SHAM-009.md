# SHAM-009: 16x16 Pixel ItemIcon Sprites, Resale Color-Coding, Autopay Controls, Inflation HUD & BANKRUPT Modal

- **Status:** Done
- **Owner Skill:** `ui-animator`
- **Branch:** `feature/SHAM-009-item-icons-autopay-bankrupt-ui` (branched from `develop`, merged into `develop`)
- **Depends On:** `SHAM-003`, `SHAM-006`, `SHAM-007`, `SHAM-008`

## Goal

Upgrade the `640×360` pixel-art desk UI with custom `16×16` pixel-art icons (`ItemIcon.tsx` + `MANIFEST.md` coverage for all 46 items), instant red/green Buy vs. Est. Sell resale feedback on Trolley & Flip Tray, per-card `AUTOPAY: MIN [ON/OFF]` toggles and fee readouts, 5-cycle `INFLATION` HUD indicators, Statement Stamp fee/autopay/missed payment chips, and a diegetic `BANKRUPT` Game Over modal.

## Acceptance Criteria

- [x] Created `src/components/ItemIcon.tsx` rendering `/assets/items/<item-id>.png` with seamless fallback to crisp `16×16` (`shapeRendering="crispEdges"`) retro-palette pixel-art SVG sprites for all 46 items in `src/data/items.ts`.
- [x] Documented all 46 item IDs, paths (`public/assets/items/<item-id>.png`), `16x16` dimensions, and pixel-art descriptions in `public/assets/MANIFEST.md`.
- [x] Updated `TrolleyTray.tsx` and `FlipTray.tsx` to render `<ItemIcon size={16} />` and color-code Buy vs. Est. Sell payouts (oxblood red loss when `estSell < buyPrice`, bureau green profit when `estSell >= buyPrice`).
- [x] Added `AUTOPAY: MIN [ON/OFF]` toggle and `MIN / FEE / CB` telemetry to `PayTerminal.tsx`, plus per-card `AUTO:ON / AUTO:OFF` chips and `MIN / FEE` readouts in `DeskDrawers.tsx` (`CARDS` drawer).
- [x] Added `INFL` badge to the `22px` top counter rail (`App.tsx`), `INFLATION` row to `ReceiptHud.tsx` (visible after Cycle 5 when `inflationMultiplier > 1`), and `INFLATION` / `+CASHBACK` stats to the `PERKS` drawer.
- [x] Updated `StatementStamp.tsx` to display `FEE`, `AUTO`, and `MISSED -25!` settlement bars on statement close.
- [x] Added diegetic `BANKRUPT` pixel-art Game Over modal (`status === 'lost'`) displaying `bankruptReason`, run stats, and a `NEW RUN` button in `App.tsx`.
- [x] Strict `640×360` pixel-art compliance verified: zero `#000000`, zero `#ffffff`, `0px` border-radius, hard pixel offset shadows, zero generic fonts/blur/SaaS gradients.
- [x] `npm.cmd test` and `npm.cmd run build` pass with zero errors.

## Technical Notes

- Implemented on branch `feature/SHAM-009-item-icons-autopay-bankrupt-ui` (`commit 22c13f6`, merged into `develop` at `3754790`).
- Every `RAW_ITEM_GRIDS` entry in `src/components/ItemIcon.tsx` uses strictly 16 rows × 16 characters mapped exclusively to the committed earthy retro desk hex palette.

## QA Sign-Off

- [x] Acceptance criteria verified (`commit 22c13f6`, merge `3754790`)
- [x] Branch merged cleanly into `develop` (never `master`)
- **Notes:** Audited programmatically across all 46 item sprites (46/46 exact `16×16` grids, 46/46 `MANIFEST.md` entries, 0 visual/color/radius/font violations).
