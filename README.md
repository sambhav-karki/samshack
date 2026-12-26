# Credit Roguelike: ShamShack

A real-time pixel-art credit management roguelike built on a strict **`640×360` integer-scaled** retro-banking desk (*Papers, Please* × *Balatro* × *Sardinky*).

Start at **300 Credit Score**, **\$25 Cash**, **1.0× Sell Power**, and a **\$100 ShamShack Credit Builder** card. Buy depreciating goods off a scrolling countertop trolley, flip them for cash, survive scaling cycle fees and 5-cycle inflation, unlock higher credit lines, and scale all the way to systemic debt without going bankrupt.

---

## Win & Loss Conditions

| Outcome | Condition |
| --- | --- |
| **WIN** | Reach **`$1,000,000,000,000` (`$1.00T`) Total Debt** while holding a **Credit Score ≥ 670 (`Good+`)** |
| **BANKRUPT** | Empty Flip Tray with `Cash + Available Credit` unable to afford any item on the trolley, **or** defaulting on a cycle payment with `$0` cash and all cards maxed out |

---

## Core Gameplay Loop

1. **Buy from the Trolley Tray (on Credit):** Items scroll continuously across the countertop conveyor—starting with cheap real-life goods (*Instant Ramen Pack*, *Gas Station Lighter*, *Thrift Store T-Shirt*, *Used Phone Charger*, *Cracked Headphones*, *Discount Sneakers*) and scaling across 8 tiers up to sovereign debt tranches.
2. **Survive Resale Depreciation:** Most everyday items sell at a loss at `1.0×` Sell Power (`0.28×–0.55×` resale ratio). Hunt rare flipper items (`0.95×–1.30×`) and stack **Perks & Upgrades** (`+Sell Power`, `+Resale`, `+Cashback`, `+Credit Limit`, `+Luck`, `Auto-Flipper`, `+CS Multiplier`).
3. **Flip for Cash:** Click items in your **Flip Tray** (or hit `FLIP ALL`) to cash out:
   ```text
   Sale Cash = Math.round(BuyPrice × ResaleRatio × SellPower × PerkMultipliers)
   ```
4. **Pay Down Your Card:** Use `MIN`, `SWEET 8%` (drops total utilization straight into the `1%–14%` sweet spot), or `CUSTOM` payments—or toggle **`AUTOPAY: MIN [ON/OFF]`** per card.
5. **Close the 30-Second Billing Cycle:** Credit Score **never ticks per second**. It recalculates strictly when each 30-second Billing Cycle closes, after flat per-card `cycleFee` charges and Autopay / minimum payment checks settle.
6. **Outpace 5-Cycle Inflation:** Starting at **Cycle 6**, incoming trolley item prices compound by **`+20%` every 5 cycles** (`1.0×` Cycles 1–5 → `1.2×` Cycles 6–10 → `1.44×` Cycles 11–15 → `1.73×` Cycles 16–20…).

---

## Credit Score Math (200–850 Range)

At every **30-second Billing Cycle close**, your Credit Score change is calculated from three factors:

### 1. Utilization Bracket (`totalDebt / totalCreditLimit`)

| Utilization | Zone | Base CS Delta |
| --- | --- | --- |
| `0%` | Inactive | `-2` |
| `1% – 14%` | Sweet Spot | `+6` |
| `15% – 29%` | Healthy | `+3` |
| `30% – 74%` | Warning | `-5` |
| `75%+` | Danger | `-12` |

### 2. Total Balance Scaling
```text
balanceScale = Math.max(0.35, Math.log10(Math.max(10, totalDebt)) - 1)
```
Starter balances (`$10–$50`) only nudge your score by `±1` to `±4`, while balances in the thousands, millions, and billions drive much bigger swings.

### 3. Bureau Luck Roll & Missed Payments
- **Luck Roll:** Starts at a `15%` trigger chance (`luck = 1.0`), scaling up to `85%`. On a good cycle (`baseDelta > 0`), Luck multiplies gains by **`1.25×–2.00×`**. On a bad cycle (`baseDelta < 0`), Luck softens the drop to **`0.50×–0.85×`**.
- **Missed Payment:** Failing to cover a card's minimum payment (`Math.max(baseMinPayment, Math.ceil(balance × minPaymentRate))`) adds the card's `lateFee` to your balance and hits your score for **`-25 CS`** per delinquent card.

---

## Credit Card Tiers (8 Unlockable Cards)

| Card | Unlock CS | Credit Limit | Min Payment | Cycle Fee | Late Fee |
| --- | --- | --- | --- | --- | --- |
| **ShamShack Credit Builder** | `300` (Start) | `$100` | `$5` / `3%` | `$2` | `$15` |
| **Corner Store Secured** | `360` | `$500` | `$15` / `4%` | `$6` | `$35` |
| **Bronze Hustle Cash** | `430` | `$2,500` | `$35` / `4.5%` | `$18` | `$85` |
| **Subprime Gold Churner** | `510` | `$25,000` | `$100` / `5%` | `$75` | `$350` |
| **Platinum Shell Corp** | `590` | `$500,000` | `$450` / `6%` | `$400` | `$2,500` |
| **Obsidian Leverage Line** | `670` | `$25,000,000` | `$5,000` / `6.5%` | `$3,500` | `$25,000` |
| **Hedge Syndicate Black** | `730` | `$5,000,000,000` | `$250,000` / `7%` | `$150,000` | `$1,500,000` |
| **Mythic Sovereign Credit** | `790` | `$2,000,000,000,000` | `$25,000,000` / `8%` | `$15,000,000` | `$150,000,000` |

---

## Pixel-Art Specs & Custom Art Drop-In

- **Virtual Resolution:** `640 × 360` (16:9), integer-scaled (`1×`, `2×`, `3×`, `4×`, `6×`) with `image-rendering: pixelated`.
- **Styling:** `0px` border radius, `1px`/`2px` `#1a1618` pixel borders, hard offset shadows, `Silkscreen` & `VT323` bitmap fonts, and a flat earthy retro-banking palette.
- **Swap In Your Own Pixel Art Anytime:**
  - **Credit Cards:** Drop `96×60` (or `64×40`) PNGs into `public/assets/cards/<card-id>.png` — rendered automatically via `src/components/CardSprite.tsx`.
  - **Trolley Items (46 total):** Drop `16×16` PNGs into `public/assets/items/<item-id>.png` — rendered automatically via `src/components/ItemIcon.tsx` (falls back to crisp built-in 16×16 SVG pixel icons).
  - See [`public/assets/MANIFEST.md`](./public/assets/MANIFEST.md) for every filename, dimension, safe zone, and palette hex code.

---

## Getting Started

### Prerequisites
- **Node.js** (v20+ / LTS)

### Install & Run
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (default `http://localhost:5173`).

> **Windows PowerShell note:** If PowerShell blocks `npm.ps1`, run `npm.cmd run dev` (or enable scripts once with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`).

### Tests & Production Build
```bash
npm test        # Runs Vitest suite (47 unit, catalog, and end-to-end tests)
npm run build   # TypeScript type-check (tsc -b) + Vite production bundle
npm run preview # Preview production build locally
```

---

## Project Structure

```text
samshack/
├── src/
│   ├── engine/       # Pure TypeScript simulation, billing cycle math, RNG, formatting
│   ├── data/         # 8 credit cards, 46 trolley items, 11 permanent upgrades
│   ├── components/   # 640x360 pixel UI (IntroScreen, TutorialOverlay, TrolleyTray,
│   │                 # FlipTray, PayTerminal, ReceiptHud, StatementStamp, CardSprite, ItemIcon)
│   ├── storage/      # Versioned localStorage run persistence & tutorialCompleted flag
│   └── styles/       # Pixel-snapped Framer Motion presets (plain-English comments)
├── tests/            # Vitest suites (engine.test.ts, catalog.test.ts, e2e.test.ts)
├── public/assets/    # 2D pixel-art sprite drop-in folders & MANIFEST.md
├── .tickets/         # Ticket specs (SHAM-001..SHAM-012) & BOARD.md
└── AGENTS.md         # Architecture, visual rules & branching workflow
```

---

## Tech Stack

- **Vite + React + TypeScript** (strict mode)
- **Framer Motion** (pixel-snapped mechanical transitions)
- **Vitest + jsdom** (deterministic seeded simulation & catalog verification)
