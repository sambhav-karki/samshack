# Credit Roguelike: ShamShack — Ticket Board

> **Win Condition:** Reach **$1,000,000,000,000 ($1T)** in Total Debt while keeping **Credit Score >= 670 (Good+)**.  
> **Branch Rule:** Branch every ticket from `develop` as `feature/SHAM-XXX-<slug>`. Never commit directly to `master`.

## Backlog

_None_

## In Progress

_None_

## In Review

_None_

## Done

| ID | Title | Owner Skill | Branch | Depends On |
| --- | --- | --- | --- | --- |
| [SHAM-001](./SHAM-001.md) | Core Trolley, Flip, Utilization & Credit Score Engine | `engine-architect` | `feature/SHAM-001-core-trolley-engine` | — |
| [SHAM-002](./SHAM-002.md) | Credit Cards, Trolley Items, Perks & Upgrades Catalog | `content-designer` | `feature/SHAM-002-items-cards-perks-catalog` | `SHAM-001` |
| [SHAM-003](./SHAM-003.md) | 640x360 Pixel-Art Trolley Desk, Isolated CardSprite & Drawers UI | `ui-animator` | `feature/SHAM-003-trolley-card-pixel-ui` | `SHAM-001`, `SHAM-002` |
| [SHAM-004](./SHAM-004.md) | PM Board Alignment & End-to-End QA Verification | `ticket-pm-qa` | `feature/SHAM-004-qa-board-verification` | `SHAM-001`, `SHAM-002`, `SHAM-003` |
| [SHAM-005](./SHAM-005.md) | Billing-Cycle Credit Score Rebalance (Balance Scale & Luck) | `engine-architect` | `feature/SHAM-005-billing-cycle-cs-rebalance` | `SHAM-001` |
| [SHAM-006](./SHAM-006.md) | Billing Cycle HUD Countdown, 3s Fading CS Delta Pop & Statement Stamp | `ui-animator` | `feature/SHAM-006-statement-hud-feedback` | `SHAM-003`, `SHAM-005` |
| [SHAM-007](./SHAM-007.md) | Resale Depreciation, Per-Card Autopay & Fees, 5-Cycle Inflation, and Bankruptcy Engine | `engine-architect` | `feature/SHAM-007-depreciation-autopay-inflation-engine` | `SHAM-001`, `SHAM-005` |
| [SHAM-008](./SHAM-008.md) | Depreciating Trolley Item Catalog, Scaling Card Fees & Cashback Perks | `content-designer` | `feature/SHAM-008-depreciation-catalog-fees` | `SHAM-002`, `SHAM-007` |
| [SHAM-009](./SHAM-009.md) | 16x16 Pixel ItemIcon Sprites, Resale Color-Coding, Autopay Controls, Inflation HUD & BANKRUPT Modal | `ui-animator` | `feature/SHAM-009-item-icons-autopay-bankrupt-ui` | `SHAM-003`, `SHAM-006`, `SHAM-007`, `SHAM-008` |
| [SHAM-010](./SHAM-010.md) | QA Audit & Board Sign-Off for Roguelike Systems (SHAM-007 through SHAM-009) | `ticket-pm-qa` | `feature/SHAM-010-qa-and-board-update` | `SHAM-007`, `SHAM-008`, `SHAM-009` |
| [SHAM-011](./SHAM-011.md) | Pixel-Art Intro / Title Screen (`640x360`) | `ui-animator` | `feature/SHAM-011-pixel-intro-screen` | `SHAM-003`, `SHAM-009` |
| [SHAM-012](./SHAM-012.md) | Credit Roguelike Rebrand & 5-Step Live-Frame Tutorial Overlay | `ui-animator` | `feature/SHAM-012-rebrand-and-live-tutorial` | `SHAM-011` |
