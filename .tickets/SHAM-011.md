# SHAM-011: Pixel-Art Intro / Title Screen (`640×360`)

- **Status:** Done
- **Owner Skill:** `ui-animator`
- **Branch:** `feature/SHAM-011-pixel-intro-screen` (branched from `develop`, merged into `develop`)
- **Depends On:** `SHAM-003`, `SHAM-009`

## Goal

Add a stylized, diegetic `640×360` pixel-art Intro / Title Screen with a stamped `SAMSHACK` retro-marquee centerpiece, delayed `PLAY` (and conditional `CONTINUE`) reveal, keyboard start (`Enter` / `Space`), and full pause gating of the game loop until the player enters `'playing'`.

## Acceptance Criteria

- [x] `src/components/IntroScreen.tsx` renders a full `640×360` integer-scaled desk scene (banker's green mat, 16×16 cutting-mat grid, flat 2px pixel scanlines, stacked manila envelopes, thermal receipt slip, starter `CardSprite` prop, brass corner tacks) with `0px` border-radius, `2px solid #1a1618` borders, hard pixel offset shadows, and zero SaaS cards/gradients/fluff copy.
- [x] Bold chunky pixel `SAMSHACK` marquee logo stamps into place using pixel-snapped Framer Motion configs in `src/styles/animations.ts` (`INTRO_LOGO_STAMP_DURATION`, `introLogoStampVariants`) with plain-English parameter comments.
- [x] Crisp `PLAY` button pops in after `INTRO_PLAY_DELAY_SECONDS` (`0.95s`), with hover highlight and 2px down-right click press state, plus conditional `CONTINUE` button shown only when `hasSave()` is true.
- [x] Pressing `PLAY` (or hitting `Enter` / `Space`) transitions cleanly into `screen = 'playing'` and starts the billing cycle timer and trolley loop.
- [x] `src/App.tsx` gates the main game behind `screen: 'intro' | 'playing'` (default `'intro'`), completely pausing `requestAnimationFrame`, billing cycle timer, trolley scrolling, and auto-save while on `'intro'`.
- [x] `NEW` / `BANKRUPT` / `WIN` restart buttons stay on `'playing'`; top-rail `TITLE` button and clickable `SHAMSHACK` plaque save and return to `'intro'`.
- [x] `npm test` and `npm run build` pass cleanly.

## Technical Notes

- Added `src/components/IntroScreen.tsx` and exported `INTRO_LOGO_STAMP_DURATION`, `INTRO_PLAY_DELAY_SECONDS`, `INTRO_CONTINUE_STAGGER_SECONDS`, `introLogoStampVariants`, `introPlayRevealVariants`, `introContinueRevealVariants`, and `introDeskPropVariants` in `src/styles/animations.ts`.

## QA Sign-Off

- [x] Acceptance criteria verified (`commit 4c4e31a`)
- [x] Branch merged cleanly into `develop` (never `master`)
- **Notes:** `npm.cmd test` passed `46/46`; `npm.cmd run build` succeeded with 0 errors.
