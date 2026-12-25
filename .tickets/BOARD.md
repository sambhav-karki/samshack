# Credit Sim: ShamShack — Ticket Board

> **Win Condition:** Reach **$1,000,000,000,000 ($1T)** in Total Debt while keeping **Credit Score >= 670 (Good+)**.  
> **Branch Rule:** Branch every ticket from `develop` as `feature/SHAM-XXX-<slug>`. Never commit directly to `master`.

## Backlog

| ID | Title | Owner Skill | Branch | Depends On |
| --- | --- | --- | --- | --- |
| [SHAM-001](./SHAM-001.md) | Core Real-Time Tick Loop, Utilization & Credit Score Engine | `engine-architect` | `feature/SHAM-001-core-tick-loop` | — |
| [SHAM-002](./SHAM-002.md) | Starter Content Catalog (Cards, Mailers, Machines, Modifiers, Upgrades) | `content-designer` | `feature/SHAM-002-starter-content-catalog` | `SHAM-001` |
| [SHAM-003](./SHAM-003.md) | Interactive HUD, Card Wallet & Framer Motion Juice | `ui-animator` | `feature/SHAM-003-hud-and-wallet-ui` | `SHAM-001`, `SHAM-002` |
| [SHAM-004](./SHAM-004.md) | Pre-Approved Mailer Inbox, Machines & Auto-Save Integration | `engine-architect`, `ui-animator` | `feature/SHAM-004-mailers-machines-autosave` | `SHAM-002`, `SHAM-003` |

## In Progress

_None yet — pick up `SHAM-001` first!_

## In Review

_None_

## Done

_None_
