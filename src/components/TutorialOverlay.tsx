import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import { motion } from 'framer-motion';
import {
  pixelTransformTemplate,
  tutorialTooltipVariants,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from '../styles/animations';

export interface TutorialStep {
  /** Stable identifier for this tutorial step. */
  id: string;
  /** Short uppercase heading displayed at the top of the pixel tooltip card. */
  title: string;
  /** Small stamped pill label in the tooltip header. */
  badge: string;
  /** Plain-English explanation shown to the player. Edit this text directly to tweak wording! */
  body: string;
  /**
   * One or more `data-tutorial-target` attribute values in the live game UI
   * that will be punched out of the dark scrim and highlighted with a brass pixel border.
   */
  targetIds: readonly string[];
  /**
   * Fixed virtual-pixel anchor inside the 640x360 viewport so the tooltip never
   * overlaps the highlighted frame or clips outside the stage.
   */
  tooltipPos: {
    left: number;
    top: number;
    width: number;
  };
}

/**
 * Editable 5-step interactive tutorial copy and highlight targets.
 * Tweak any `title`, `badge`, or `body` string below to adjust the tutorial wording.
 */
export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    id: 'starter-card',
    title: 'YOUR CREDIT BUILDER CARD',
    badge: '$100 LIMIT · 300 CS',
    body: 'Buy items on credit to build utilization. Keep it low, pay it off.',
    targetIds: ['starter-card'],
    tooltipPos: { left: 16, top: 32, width: 276 },
  },
  {
    id: 'trolley-tray',
    title: 'SIDESCROLLING TROLLEY',
    badge: 'BUY ON CREDIT',
    body: 'Click items to buy on credit. Some items grant perks—most resell for less than you paid.',
    targetIds: ['trolley-tray'],
    tooltipPos: { left: 16, top: 138, width: 296 },
  },
  {
    id: 'flip-tray',
    title: 'FLIP TRAY & SELL POWER',
    badge: 'BUY x RESALE x PWR',
    body: 'Flip items here for cash (Buy Price × Resale × Sell Power) to pay down your card.',
    targetIds: ['flip-tray'],
    tooltipPos: { left: 222, top: 138, width: 234 },
  },
  {
    id: 'hud-cycle',
    title: 'TOP HUD & BILLING CYCLE',
    badge: 'GOAL: $1.00T · 670+ CS',
    body: 'Score only updates when the cycle closes. Stay at 1%–14% utilization for the best boost. Reach $1.00T debt with 670+ score.',
    targetIds: ['cycle-bar', 'util-meter', 'bureau-score'],
    tooltipPos: { left: 56, top: 108, width: 344 },
  },
  {
    id: 'autopay-inflation',
    title: 'AUTOPAY & INFLATION',
    badge: '5-CYCLE INFLATION',
    body: 'Toggle Autopay to cover minimums automatically. Prices inflate every 5 cycles—run out of credit & cash and you go BANKRUPT.',
    targetIds: ['autopay-toggle'],
    tooltipPos: { left: 16, top: 36, width: 306 },
  },
];

interface HighlightRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TutorialOverlayProps {
  stageRef: RefObject<HTMLDivElement | null>;
  scale: number;
  onComplete: () => void;
  onSkip: () => void;
}

const CUTOUT_PADDING = 2;

export function TutorialOverlay({
  stageRef,
  scale,
  onComplete,
  onSkip,
}: TutorialOverlayProps) {
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [rects, setRects] = useState<HighlightRect[]>([]);

  const step = TUTORIAL_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;

  const measureTargets = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl) {
      setRects([]);
      return;
    }

    const stageBox = stageEl.getBoundingClientRect();
    if (stageBox.width <= 0 || stageBox.height <= 0) {
      setRects([]);
      return;
    }

    const scaleX = stageBox.width / VIRTUAL_WIDTH;
    const scaleY = stageBox.height / VIRTUAL_HEIGHT;

    const measured: HighlightRect[] = [];
    for (const targetId of step.targetIds) {
      const targetEl = stageEl.querySelector<HTMLElement>(
        `[data-tutorial-target="${targetId}"]`,
      );
      if (!targetEl) {
        continue;
      }
      const box = targetEl.getBoundingClientRect();
      const rawX = Math.round((box.left - stageBox.left) / scaleX) - CUTOUT_PADDING;
      const rawY = Math.round((box.top - stageBox.top) / scaleY) - CUTOUT_PADDING;
      const rawW = Math.round(box.width / scaleX) + CUTOUT_PADDING * 2;
      const rawH = Math.round(box.height / scaleY) + CUTOUT_PADDING * 2;

      const x = Math.max(0, Math.min(VIRTUAL_WIDTH - 4, rawX));
      const y = Math.max(0, Math.min(VIRTUAL_HEIGHT - 4, rawY));
      const width = Math.max(4, Math.min(VIRTUAL_WIDTH - x, rawW));
      const height = Math.max(4, Math.min(VIRTUAL_HEIGHT - y, rawH));

      measured.push({ id: targetId, x, y, width, height });
    }

    setRects(measured);
  }, [stageRef, step.targetIds]);

  useLayoutEffect(() => {
    measureTargets();
    const frame = window.requestAnimationFrame(measureTargets);
    window.addEventListener('resize', measureTargets);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', measureTargets);
    };
  }, [measureTargets, scale]);

  const handleNext = useCallback(() => {
    if (isLast) {
      onComplete();
    } else {
      setStepIndex((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1));
    }
  }, [isLast, onComplete]);

  const handleBack = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  // Keyboard navigation while tutorial is open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (
          document.activeElement instanceof HTMLButtonElement &&
          e.key === 'Enter'
        ) {
          return;
        }
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (!isFirst) {
          handleBack();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleBack, handleNext, isFirst, onSkip]);

  // Defensive clamp so tooltip can never clip outside the 640x360 virtual stage
  const clampedLeft = Math.max(
    8,
    Math.min(VIRTUAL_WIDTH - step.tooltipPos.width - 8, step.tooltipPos.left),
  );
  const clampedTop = Math.max(24, Math.min(VIRTUAL_HEIGHT - 132, step.tooltipPos.top));

  return (
    <div
      className="tutorial-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Tutorial Step ${stepIndex + 1} of ${TUTORIAL_STEPS.length}: ${step.title}`}
    >
      {/* Dimmed 640x360 pixel scrim with crisp cutout windows over live UI elements */}
      <svg
        className="tutorial-scrim-svg"
        viewBox={`0 0 ${VIRTUAL_WIDTH} ${VIRTUAL_HEIGHT}`}
        width={VIRTUAL_WIDTH}
        height={VIRTUAL_HEIGHT}
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <defs>
          <mask id="shamshack-tutorial-cutout-mask">
            <rect
              x="0"
              y="0"
              width={VIRTUAL_WIDTH}
              height={VIRTUAL_HEIGHT}
              fill="white"
            />
            {rects.map((r) => (
              <rect
                key={`cut-${r.id}`}
                x={r.x}
                y={r.y}
                width={r.width}
                height={r.height}
                fill="black"
              />
            ))}
          </mask>
        </defs>

        <rect
          x="0"
          y="0"
          width={VIRTUAL_WIDTH}
          height={VIRTUAL_HEIGHT}
          fill="#1a1618"
          fillOpacity="0.72"
          mask="url(#shamshack-tutorial-cutout-mask)"
        />
      </svg>

      {/* Crisp 2px brass + ink highlight borders around each live cutout */}
      {rects.map((r) => (
        <div
          key={`frame-${r.id}`}
          className="tutorial-spotlight-frame"
          style={{
            left: `${r.x}px`,
            top: `${r.y}px`,
            width: `${r.width}px`,
            height: `${r.height}px`,
          }}
          aria-hidden="true"
        >
          <span className="tutorial-corner tutorial-corner--tl" />
          <span className="tutorial-corner tutorial-corner--tr" />
          <span className="tutorial-corner tutorial-corner--bl" />
          <span className="tutorial-corner tutorial-corner--br" />
        </div>
      ))}

      {/* Anchored pixel-art manila tooltip box */}
      <motion.div
        key={`tut-step-${step.id}`}
        className="tutorial-tooltip"
        style={{
          left: `${clampedLeft}px`,
          top: `${clampedTop}px`,
          width: `${step.tooltipPos.width}px`,
        }}
        variants={tutorialTooltipVariants}
        initial="hidden"
        animate="visible"
        transformTemplate={pixelTransformTemplate}
      >
        <div className="tutorial-tooltip-head">
          <span className="tutorial-step-count">
            STEP {stepIndex + 1}/{TUTORIAL_STEPS.length}
          </span>
          <span className="tutorial-step-badge">{step.badge}</span>
        </div>

        <div className="tutorial-tooltip-title">{step.title}</div>
        <p className="tutorial-tooltip-body">{step.body}</p>

        <div className="tutorial-tooltip-footer">
          <button
            type="button"
            className="px-btn px-btn-xs tutorial-skip-btn"
            onClick={onSkip}
          >
            SKIP
          </button>

          <div className="tutorial-nav-group">
            <button
              type="button"
              className="px-btn px-btn-xs tutorial-back-btn"
              disabled={isFirst}
              onClick={handleBack}
            >
              BACK
            </button>
            <button
              type="button"
              className={`px-btn px-btn-xs ${
                isLast ? 'px-btn-good' : 'px-btn-primary'
              } tutorial-next-btn`}
              onClick={handleNext}
            >
              {isLast ? 'START' : 'NEXT'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
