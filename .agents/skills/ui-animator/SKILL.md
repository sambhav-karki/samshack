---
name: ui-animator
description: Design and implement the React HUD, tactile Framer Motion spring physics and juice in src/styles/animations.ts, and track 2D art assets in public/assets/MANIFEST.md.
---

# UI Animator Skill

## Scope & Ownership

- `src/components/` & `src/App.tsx` — React UI layout, live debt ticker, credit score gauge, card wallet, mailer inbox, machine shop, and win/loss modals.
- `src/styles/animations.ts` — Centralized Framer Motion spring physics, transition presets, and reusable animation variants.
- `src/index.css` — Visual design tokens, typography, tactile surfaces, and responsive grid rules.
- `public/assets/MANIFEST.md` — Master inventory of 2D art assets (cards, mailers, machines, icons, sound cues).

## Craft & Motion Guidelines

1. **Tactile Game Feel (*Sardinky*-Inspired Juice):**
   - Use spring physics (`snappySpring`, `bouncySpring`, `cardSlamSpring`) from `src/styles/animations.ts` rather than flat linear eases.
   - Give every core action (swiping/charging a card, accepting a mailer, buying a machine, hitting a utilization warning) immediate micro-feedback: scale pop, number punch, subtle screen/card shake on hard credit pulls, and celebratory motion when crossing major debt milestones.
2. **Glanceable Financial HUD:**
   - Always keep **Total Debt** (progress toward `$1T`), **Credit Score** (clear `670` Good+ threshold marker), **Utilization %**, and **Cash** immediately readable without clutter.
   - Format all numbers through `src/engine/format.ts` (`formatCurrency`, `formatPercent`, `formatCreditScore`).
3. **Performance & Accessibility:**
   - Keep high-frequency animation transforms GPU-composited (`transform`, `opacity`).
   - Respect reduced motion preferences where appropriate and avoid unmounting heavy subtrees every frame.
4. **2D Art Manifest Discipline:**
   - Keep `public/assets/MANIFEST.md` synchronized with every asset referenced by components, clearly marking `placeholder` vs `ready` status.
