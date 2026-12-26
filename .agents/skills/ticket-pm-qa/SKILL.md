---
name: ticket-pm-qa
description: Manage Credit Roguelike ShamShack project tickets, Kanban board, branch hygiene, acceptance criteria, and QA verification in .tickets/BOARD.md and .tickets/SHAM-XXX.md.
---

# Ticket PM & QA Skill

## Scope & Ownership

- `.tickets/BOARD.md` — Single source of truth for sprint status across `Backlog`, `In Progress`, `In Review`, and `Done`.
- `.tickets/template.md` — Canonical template for creating new `SHAM-XXX` tickets.
- `.tickets/SHAM-XXX.md` — Individual ticket specifications, acceptance criteria, technical notes, and QA checklists.

## Workflow Rules

1. **Ticket Creation:**
   - Assign the next sequential ID (`SHAM-001`, `SHAM-002`, ...).
   - Copy the structure from `.tickets/template.md`.
   - Specify clear, testable Acceptance Criteria, target branch (`feature/SHAM-XXX-<slug>`), owner skill, and dependencies.
   - Register the new ticket in `.tickets/BOARD.md`.

2. **Branch & Lifecycle Tracking:**
   - Verify branches follow `feature/SHAM-XXX-<slug>` created from `develop`.
   - Never allow direct commits to `master`.
   - Update both the ticket's `Status` header and `.tickets/BOARD.md` whenever a ticket transitions state.

3. **QA Sign-Off Checklist:**
   - Confirm all Acceptance Criteria in `.tickets/SHAM-XXX.md` are checked off.
   - Verify `npm test` and `npm run build` pass cleanly.
   - Verify win-condition invariants (`Total Debt >= $1T` AND `Credit Score >= 670`) are not broken by regressions.
   - Record QA notes and verification commands at the bottom of the ticket before moving it to `Done`.
