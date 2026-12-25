import type { Transition, Variants } from 'framer-motion';

/**
 * Tactile spring physics inspired by Sardinky — crisp, punchy, and playful.
 */
export const snappySpring: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 32,
  mass: 0.75,
};

export const bouncySpring: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 18,
  mass: 0.85,
};

export const cardSlamSpring: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 24,
  mass: 1.1,
};

export const tickerSpring: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 28,
  mass: 0.6,
};

export const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.94, rotate: -2 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotate: 0,
    transition: cardSlamSpring,
  },
  hover: {
    y: -4,
    scale: 1.015,
    transition: snappySpring,
  },
  tap: {
    scale: 0.975,
    transition: snappySpring,
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    y: -16,
    transition: { duration: 0.18 },
  },
};

export const mailerVariants: Variants = {
  hidden: { opacity: 0, x: 40, rotate: 4, scale: 0.92 },
  visible: {
    opacity: 1,
    x: 0,
    rotate: 0,
    scale: 1,
    transition: bouncySpring,
  },
  shred: {
    opacity: 0,
    y: 36,
    scaleY: 0.3,
    rotate: -6,
    transition: { duration: 0.22 },
  },
};

export const panelVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: snappySpring,
  },
};

export const popNumberVariants: Variants = {
  idle: { scale: 1 },
  pop: {
    scale: [1, 1.16, 1],
    transition: { duration: 0.24, ease: 'easeOut' },
  },
};

export const shakeVariants: Variants = {
  idle: { x: 0 },
  shake: {
    x: [0, -7, 7, -5, 5, -2, 0],
    transition: { duration: 0.35, ease: 'easeInOut' },
  },
};
