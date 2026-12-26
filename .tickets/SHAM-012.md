# SHAM-012: Credit Roguelike Rebrand & 5-Step Live-Frame Tutorial Overlay

- **Status:** Done
- **Owner Skill:** `ui-animator`, `engine-architect`
- **Branch:** `feature/SHAM-012-rebrand-and-live-tutorial` (branched from `develop`, merged into `develop`)
- **Depends On:** `SHAM-011`

## Goal

Rename `"Credit Sim"` to `"Credit Roguelike"` across all user-facing titles and documentation, and build a crisp 5-step `640×360` pixel-art spotlight tutorial (`src/components/TutorialOverlay.tsx`) highlighting the live game UI frames while pausing the billing cycle timer and trolley scrolling.

## Acceptance Criteria

- [x] Replaced `"Credit Sim"` with `"Credit Roguelike"` across `index.html`, `README.md`, `AGENTS.md`, `public/assets/MANIFEST.md`, `src/components/IntroScreen.tsx`, `.agents/`, and `.tickets/` without renaming folders, Git branches, or ticket IDs.
- [x] Created `src/components/TutorialOverlay.tsx` with 5 live-frame spotlight steps (`starter-card`, `trolley-tray`, `flip-tray`, `cycle-bar` + `util-meter` + `bureau-score`, `autopay-toggle`) using crisp `640×360` SVG cutout masking and pixel borders (`0px` radius, `#1a1618` hard shadows).
- [x] Tooltip card stays cleanly anchored inside `640×360` with `BACK`, `NEXT`/`START`, `SKIP`, and keyboard shortcuts (`ArrowLeft`, `ArrowRight`, `Enter`, `Escape`).
- [x] Added `tutorialCompleted: boolean` persistence (`loadTutorialCompleted` / `saveTutorialCompleted`) in `src/storage/saveStore.ts` that survives `clearSave()` across new runs.
- [x] Automatically triggers tutorial on a new run from `IntroScreen` `PLAY` unless `tutorialCompleted` is `true`, and adds a tiny `?` pixel button in the top HUD corner to replay anytime.
- [x] Billing cycle countdown timer, trolley conveyor movement, and auto-save timer stay completely paused while the tutorial overlay is active.
- [x] `npm test` and `npm run build` pass with zero errors.

## Technical Notes

- Editable step definitions live in `TUTORIAL_STEPS` at the top of `src/components/TutorialOverlay.tsx`.
- Live DOM target anchors use `data-tutorial-target` on `PayTerminal`, `TrolleyTray`, `FlipTray`, `ReceiptHud`, and `App` (`cycle-bar`).

## QA Sign-Off

- [x] Zero remaining `"Credit Sim"` matches across repo
- [x] `npm.cmd test` and `npm.cmd run build` verified clean
- [x] Branch merged cleanly into `develop` (never `master`)
- **Notes:** Verified `47/47` Vitest tests and clean TypeScript + Vite build.
