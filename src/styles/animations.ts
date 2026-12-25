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
