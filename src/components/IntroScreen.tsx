import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { CREDIT_CARDS } from '../data/cards';
import {
  introContinueRevealVariants,
  introDeskPropVariants,
  introLogoStampVariants,
  introPlayRevealVariants,
  pixelTransformTemplate,
} from '../styles/animations';
import { CardSprite, type CardSpriteCard } from './CardSprite';

export interface IntroScreenProps {
  hasSavedRun: boolean;
  scale: number;
  onPlay: () => void;
  onContinue: () => void;
}

const INTRO_PROP_CARD: CardSpriteCard = {
  ...CREDIT_CARDS[0],
  balance: 10,
};

export function IntroScreen({
  hasSavedRun,
  scale,
  onPlay,
  onContinue,
}: IntroScreenProps) {
  const playBtnRef = useRef<HTMLButtonElement | null>(null);
  const continueBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const isActivateKey =
        event.key === 'Enter' || event.key === ' ' || event.code === 'Space';
      if (!isActivateKey) {
        return;
      }

      const active = document.activeElement;
      if (
        active === continueBtnRef.current ||
        active === playBtnRef.current
      ) {
        // Let the explicitly focused button handle its own Enter/Space activation
        // so CONTINUE triggers onContinue (and PLAY never double-fires).
        return;
      }

      event.preventDefault();
      onPlay();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onPlay]);

  return (
    <section
      className="intro-screen"
      aria-label="SamShack Title Screen"
    >
      {/* Faded banker's green desk mat framed by the wooden countertop */}
      <div className="intro-mat">
        {/* Flat 2px pixel scanline overlay */}
        <div className="intro-scanlines" aria-hidden="true" />

        {/* Brass corner tacks pinning the mat to the countertop */}
        <span className="intro-tack intro-tack--tl" aria-hidden="true" />
        <span className="intro-tack intro-tack--tr" aria-hidden="true" />
        <span className="intro-tack intro-tack--bl" aria-hidden="true" />
        <span className="intro-tack intro-tack--br" aria-hidden="true" />

        {/* Left corner background prop: stacked pixel manila envelopes */}
        <motion.div
          className="intro-prop-envelopes"
          aria-hidden="true"
          variants={introDeskPropVariants}
          initial="hidden"
          animate="visible"
          transformTemplate={pixelTransformTemplate}
        >
          <div className="intro-env intro-env--back" />
          <div className="intro-env intro-env--mid" />
          <div className="intro-env intro-env--top">
            <div className="intro-env-flap">
              <span className="intro-env-seal" />
            </div>
            <div className="intro-env-body">
              <div className="intro-env-lines">
                <span className="intro-env-line intro-env-line--long" />
                <span className="intro-env-line intro-env-line--med" />
                <span className="intro-env-line intro-env-line--short" />
              </div>
              <span className="intro-env-stamp">APPR</span>
            </div>
          </div>
        </motion.div>

        {/* Right corner background prop: thermal receipt slip + starter pixel credit card */}
        <motion.div
          className="intro-prop-right"
          aria-hidden="true"
          variants={introDeskPropVariants}
          initial="hidden"
          animate="visible"
          transformTemplate={pixelTransformTemplate}
        >
          <div className="intro-receipt-prop">
            <div className="intro-receipt-prop-head">BUREAU</div>
            <div className="intro-receipt-prop-rows">
              <div className="intro-receipt-prop-row">
                <span>GOAL</span>
                <span className="intro-receipt-prop-debt">$1T</span>
              </div>
              <div className="intro-receipt-prop-row">
                <span>FICO</span>
                <span className="intro-receipt-prop-good">670+</span>
              </div>
            </div>
            <div className="intro-receipt-prop-bars">
              <span className="intro-receipt-bar intro-receipt-bar--a" />
              <span className="intro-receipt-bar intro-receipt-bar--b" />
            </div>
          </div>

          <div className="intro-card-prop">
            <CardSprite card={INTRO_PROP_CARD} size="compact" />
          </div>
        </motion.div>

        {/* Centerpiece retro-marquee logo + delayed PLAY / CONTINUE buttons */}
        <div className="intro-center">
          <motion.div
            className="intro-marquee-stack"
            variants={introLogoStampVariants}
            initial="hidden"
            animate="visible"
            transformTemplate={pixelTransformTemplate}
          >
            <div className="intro-subplaque">
              <span className="intro-subplaque-pip" aria-hidden="true" />
              <span>CREDIT ROGUELIKE</span>
              <span className="intro-subplaque-pip" aria-hidden="true" />
            </div>

            <div className="intro-marquee-frame">
              <span className="intro-rivet intro-rivet--tl" aria-hidden="true" />
              <span className="intro-rivet intro-rivet--tr" aria-hidden="true" />
              <span className="intro-rivet intro-rivet--bl" aria-hidden="true" />
              <span className="intro-rivet intro-rivet--br" aria-hidden="true" />

              <div className="intro-marquee-face">
                <h1 className="intro-title">SAMSHACK</h1>
                <div className="intro-marquee-trim" aria-hidden="true" />
              </div>
            </div>
          </motion.div>

          <div className="intro-actions">
            <motion.div
              className="intro-action-slot"
              variants={introPlayRevealVariants}
              initial="hidden"
              animate="visible"
              transformTemplate={pixelTransformTemplate}
            >
              <button
                ref={playBtnRef}
                type="button"
                className="intro-play-btn"
                onClick={onPlay}
              >
                <svg
                  className="intro-play-pip"
                  width="8"
                  height="10"
                  viewBox="0 0 8 10"
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                >
                  <rect x="0" y="0" width="2" height="10" fill="currentColor" />
                  <rect x="2" y="2" width="2" height="6" fill="currentColor" />
                  <rect x="4" y="3" width="2" height="4" fill="currentColor" />
                  <rect x="6" y="4" width="2" height="2" fill="currentColor" />
                </svg>
                <span>PLAY</span>
              </button>
            </motion.div>

            {hasSavedRun && (
              <motion.div
                className="intro-action-slot"
                variants={introContinueRevealVariants}
                initial="hidden"
                animate="visible"
                transformTemplate={pixelTransformTemplate}
              >
                <button
                  ref={continueBtnRef}
                  type="button"
                  className="intro-continue-btn"
                  onClick={onContinue}
                >
                  CONTINUE
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Subtle diegetic scale plate on the bottom-right wood rail */}
      <span className="intro-scale-plate" aria-hidden="true">
        {scale}X
      </span>
    </section>
  );
}
