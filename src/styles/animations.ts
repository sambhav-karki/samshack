import type { Transition, Variants } from 'framer-motion';

/**
 * Pixel-snapped motion presets for the 640x360 virtual grid.
 * Avoid mushy SaaS curves; prefer crisp, tactile mechanical hits.
 */
export const VIRTUAL_WIDTH = 640;
export const VIRTUAL_HEIGHT = 360;

export function snapPixel(value: number): number {
  return Math.round(value);
}

/**
 * Framer Motion transformTemplate helper that snaps x/y translation
 * to whole virtual pixels on the 640x360 grid.
 */
export function pixelTransformTemplate(latest: {
  x?: string | number;
  y?: string | number;
}): string {
  const rawX = typeof latest.x === 'string' ? parseFloat(latest.x) : (latest.x ?? 0);
  const rawY = typeof latest.y === 'string' ? parseFloat(latest.y) : (latest.y ?? 0);
  const x = Number.isFinite(rawX) ? Math.round(rawX) : 0;
  const y = Number.isFinite(rawY) ? Math.round(rawY) : 0;
  return `translate3d(${x}px, ${y}px, 0)`;
}

export const pixelSnapTransition: Transition = {
  type: 'tween',
  duration: 0.12,
  ease: [0.2, 0.9, 0.2, 1],
};

export const cardSlamTransition: Transition = {
  type: 'tween',
  duration: 0.14,
  ease: [0.15, 0.95, 0.25, 1],
};

export const stampHitTransition: Transition = {
  type: 'tween',
  duration: 0.1,
  ease: 'easeOut',
};

export const cardVariants: Variants = {
  hidden: { opacity: 0, y: -12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: cardSlamTransition,
  },
  hover: {
    y: -2,
    transition: pixelSnapTransition,
  },
  tap: {
    y: 2,
    transition: { duration: 0.05 },
  },
  exit: {
    opacity: 0,
    y: 12,
    transition: { duration: 0.1 },
  },
};

export const mailerVariants: Variants = {
  hidden: { opacity: 0, x: -16 },
  visible: {
    opacity: 1,
    x: 0,
    transition: pixelSnapTransition,
  },
  hover: {
    x: 2,
    transition: { duration: 0.06 },
  },
  shred: {
    opacity: 0,
    y: 16,
    transition: { duration: 0.12 },
  },
};

export const receiptVariants: Variants = {
  hidden: { opacity: 0, y: -8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: pixelSnapTransition,
  },
};

export const shakeVariants: Variants = {
  idle: { x: 0 },
  shake: {
    x: [0, -3, 3, -2, 2, -1, 0],
    transition: { duration: 0.22, ease: 'linear' },
  },
};

export const drawerVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: pixelSnapTransition,
  },
};

export const winStampVariants: Variants = {
  hidden: { opacity: 0, y: -12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: stampHitTransition,
  },
};

/**
 * Inline Credit Score Delta Pop (`+6`, `-8`, etc.) next to the Bureau score.
 *
 * Plain-English breakdown of how this animation works:
 * - Total duration is 3.6 seconds from start to finish.
 * - `times: [0, 0.03, 0.87, 1]` splits that 3.6s timeline into 3 distinct phases:
 *   1. Snap-in (0.00s -> 0.11s): Pops quickly upward from 4px below (`y: 4`) to
 *      its resting position (`y: 0`) while jumping from invisible (`opacity: 0`)
 *      to fully solid (`opacity: 1`). Uses `easeOut` for a crisp mechanical hit.
 *   2. Hold (0.11s -> 3.13s): Stays completely steady at `opacity: 1` and `y: 0`
 *      for ~3.02 full seconds so the player can easily read the exact score change.
 *   3. Fade-out (3.13s -> 3.60s): Gently floats 4px upward (`y: -4`) while fading
 *      smoothly out to `opacity: 0` over the final ~0.47 seconds (`easeIn`).
 * - Pair this with `transformTemplate={pixelTransformTemplate}` so every intermediate
 *   `y` value is rounded to a whole virtual pixel on the 640x360 grid (zero blur).
 * - Always pass `key={`cs-delta-${cycleNumber}`}` on the `<motion.span>` so React
 *   mounts a fresh element when the next billing cycle closes—this guarantees
 *   back-to-back cycles (even with identical deltas like `+6` -> `+6`) replay cleanly.
 */
export const csDeltaPopVariants: Variants = {
  // Starting frame before animation begins: hidden and 4 virtual pixels below rest.
  hidden: {
    opacity: 0,
    y: 4,
  },
  // Keyframe sequence that plays automatically on mount (`initial="hidden" animate="visible"`).
  visible: {
    // Invisible -> fully visible -> stay fully visible for 3s -> smoothly fade away.
    opacity: [0, 1, 1, 0],
    // Start 4px low -> snap to 0px -> hold steady at 0px -> drift 4px up as it fades.
    y: [4, 0, 0, -4],
    transition: {
      // Total playback time in seconds (~0.11s pop-in + ~3.02s hold + ~0.47s fade-out).
      duration: 3.6,
      // Normalized timestamps (0..1) matching the 4 entries in `opacity` and `y` above.
      times: [0, 0.03, 0.87, 1],
      // Per-segment easing: snappy pop-in, flat hold, smooth fade-out.
      ease: ['easeOut', 'linear', 'easeIn'],
    },
  },
};

/**
 * Brief Pixel-Art Statement Stamp Pop-up when a 30-second billing cycle closes.
 *
 * Plain-English breakdown of how this animation works:
 * - Total duration is 3.8 seconds so the player has plenty of time to scan the
 *   cycle number, utilization bracket, balance scale, luck bonus, and CS delta.
 * - `times: [0, 0.04, 0.88, 1]` divides the 3.8s playback into 3 phases:
 *   1. Stamp slam (0.00s -> 0.15s): Drops briskly down 10 virtual pixels
 *      (`y: -10` -> `0`) while snapping to full opacity (`0` -> `1`), mimicking
 *      a rubber stamp hitting the top of the thermal ledger receipt.
 *   2. Read window (0.15s -> 3.34s): Holds rock-solid at `y: 0` and `opacity: 1`
 *      for ~3.19 seconds so every number stays sharp and legible.
 *   3. Clean lift-off (3.34s -> 3.80s): Lifts 6 virtual pixels upward (`y: -6`)
 *      and fades to `opacity: 0` over the final ~0.46 seconds, clearing the desk.
 * - Pair with `transformTemplate={pixelTransformTemplate}` for whole-pixel snapping
 *   and `key={`stmt-${summary.cycleNumber}`}` so every new statement re-stamps cleanly.
 */
export const statementStampVariants: Variants = {
  // Starting frame: invisible and poised 10 virtual pixels above its stamp landing spot.
  hidden: {
    opacity: 0,
    y: -10,
  },
  // Keyframe sequence played once per closed billing cycle.
  visible: {
    // Snap visible on impact -> stay crisp for ~3.2s -> fade out cleanly.
    opacity: [0, 1, 1, 0],
    // Slam down from -10px to 0px -> hold planted at 0px -> lift to -6px on exit.
    y: [-10, 0, 0, -6],
    transition: {
      // Total playback time in seconds (~0.15s slam + ~3.19s hold + ~0.46s fade).
      duration: 3.8,
      // Normalized timestamps (0..1) corresponding to the 4 keyframes above.
      times: [0, 0.04, 0.88, 1],
      // Crisp stamp impact, zero drift while reading, smooth fade-out lift.
      ease: ['easeOut', 'linear', 'easeIn'],
    },
  },
};

/* =========================================================================
 * Intro / Title Screen Framer Motion Configs (SHAM-011)
 *
 * All constants and variants below are intentionally plain and self-contained
 * so you can tweak how heavy the logo stamp feels or how long the title
 * breathes before the PLAY / CONTINUE buttons pop onto the desk.
 *
 * IMPORTANT: Always pair these variants with
 * `transformTemplate={pixelTransformTemplate}` so every frame snaps to whole
 * virtual pixels on the 640x360 pixel stage (zero sub-pixel blur).
 * ========================================================================= */

/**
 * How fast (in seconds) the SAMSHACK marquee plaque slams down onto the desk.
 * - Smaller values (e.g. 0.18) feel snappier / punchier.
 * - Larger values (e.g. 0.34) feel heavier / slower.
 */
export const INTRO_LOGO_STAMP_DURATION = 0.24;

/**
 * How long (in seconds) after the Intro Screen mounts before the primary
 * `PLAY` button pops in underneath the marquee logo.
 * - Kept in the 0.8s–1.2s sweet spot (default 0.95s) so the stamped logo
 *   lands and sits cleanly on the banker's mat before inviting input.
 */
export const INTRO_PLAY_DELAY_SECONDS = 0.95;

/**
 * Extra stagger delay (in seconds) after `PLAY` appears before the secondary
 * `CONTINUE` button pops in (when a saved run exists in localStorage).
 */
export const INTRO_CONTINUE_STAGGER_SECONDS = 0.12;

/**
 * Chunky tactile stamp-down animation for the centerpiece `SAMSHACK` logo.
 *
 * Plain-English breakdown of each parameter:
 * - `hidden`: Starts completely invisible (`opacity: 0`) and poised 16 virtual
 *   pixels above its resting spot (`y: -16`).
 * - `visible.opacity`: `[0, 1, 1]` snaps cleanly to full opacity as the plaque
 *   hits the mat—no slow ghost fade.
 * - `visible.y`: `[-16, 1, 0]` drops straight down from -16px, presses 1 virtual
 *   pixel past rest (`y: 1`) on impact for tactile weight, then settles crisply
 *   at `y: 0` with zero floaty spring bounce.
 * - `transition.duration`: Controlled by `INTRO_LOGO_STAMP_DURATION` (0.24s).
 * - `transition.times`: `[0, 0.72, 1]` spends the first 72% of the duration
 *   slamming downward and the final 28% settling that 1px impact back to 0px.
 * - `transition.ease`: `['easeIn', 'easeOut']` accelerates into impact like a
 *   heavy desk stamp, then locks firmly into place.
 */
export const introLogoStampVariants: Variants = {
  hidden: {
    opacity: 0,
    y: -16,
  },
  visible: {
    opacity: [0, 1, 1],
    y: [-16, 1, 0],
    transition: {
      duration: INTRO_LOGO_STAMP_DURATION,
      times: [0, 0.72, 1],
      ease: ['easeIn', 'easeOut'],
    },
  },
};

/**
 * Delayed crisp pixel pop-in for the primary brass `PLAY` button.
 *
 * Plain-English breakdown of each parameter:
 * - `hidden`: Starts hidden (`opacity: 0`) and 4 virtual pixels below its final
 *   position (`y: 4`).
 * - `visible`: Pops 4px straight up to `y: 0` while snapping to `opacity: 1`.
 * - `transition.delay`: Waits `INTRO_PLAY_DELAY_SECONDS` (0.95s) after mount so
 *   the logo stamp gets the spotlight first.
 * - `transition.duration`: Quick 0.14s mechanical pop-in.
 * - `transition.ease`: Fast punchy start `[0.2, 0.9, 0.2, 1]` with an instant
 *   crisp stop—no rubbery overshoot.
 */
export const introPlayRevealVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 4,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      delay: INTRO_PLAY_DELAY_SECONDS,
      type: 'tween',
      duration: 0.14,
      ease: [0.2, 0.9, 0.2, 1],
    },
  },
};

/**
 * Subtle staggered pixel reveal for the `CONTINUE` button (shown only when a
 * saved run exists in localStorage).
 *
 * Plain-English breakdown of each parameter:
 * - Uses the same crisp 4px upward pixel pop (`y: 4` -> `y: 0`) as `PLAY`.
 * - `transition.delay`: Fires `INTRO_CONTINUE_STAGGER_SECONDS` (0.12s) right
 *   after `INTRO_PLAY_DELAY_SECONDS` (total ~1.07s from mount) so the two
 *   buttons step in with a clean retro arcade cadence.
 */
export const introContinueRevealVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 4,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      delay: INTRO_PLAY_DELAY_SECONDS + INTRO_CONTINUE_STAGGER_SECONDS,
      type: 'tween',
      duration: 0.14,
      ease: [0.2, 0.9, 0.2, 1],
    },
  },
};

/**
 * Subtle crisp pixel settle for decorative background desk props (stacked
 * manila envelopes, thermal receipt slip, and starter credit card prop).
 *
 * Plain-English breakdown of each parameter:
 * - `hidden`: Starts hidden (`opacity: 0`) and shifted 4 virtual pixels down.
 * - `visible`: Settles quietly onto the green mat (`y: 0`, `opacity: 1`) right
 *   as the logo lands (`delay: 0.06s`, `duration: 0.18s`), staying strictly in
 *   the background (`pointer-events: none`) so attention stays on the logo.
 */
export const introDeskPropVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 4,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      delay: 0.06,
      type: 'tween',
      duration: 0.18,
      ease: [0.2, 0.9, 0.2, 1],
    },
  },
};

/**
 * Crisp pixel pop-in for each Tutorial Overlay tooltip step (SHAM-012).
 *
 * Plain-English breakdown:
 * - Starts hidden and 4 virtual pixels lower (`y: 4`), then snaps quickly up to
 *   `y: 0` over 0.12 seconds so advancing between tutorial steps feels tactile.
 * - Pair with `transformTemplate={pixelTransformTemplate}` to snap to whole pixels.
 */
export const tutorialTooltipVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 4,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'tween',
      duration: 0.12,
      ease: [0.2, 0.9, 0.2, 1],
    },
  },
};
