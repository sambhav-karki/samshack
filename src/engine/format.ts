import {
  CREDIT_SCORE_MAX,
  CREDIT_SCORE_MIN,
  MIN_WIN_CREDIT_SCORE,
  WIN_DEBT_TARGET,
  type CreditTier,
} from './types';

const CURRENCY_SUFFIXES: ReadonlyArray<{ threshold: number; suffix: string }> = [
  { threshold: 1e15, suffix: 'Q' },
  { threshold: 1e12, suffix: 'T' },
  { threshold: 1e9, suffix: 'B' },
  { threshold: 1e6, suffix: 'M' },
  { threshold: 1e3, suffix: 'K' },
];

export interface FormatCurrencyOptions {
  compact?: boolean;
  decimals?: number;
}

export function formatCurrency(
  amount: number,
  options: FormatCurrencyOptions = {},
): string {
  if (!Number.isFinite(amount)) {
    return '$0.00';
  }

  const { compact = true, decimals = 2 } = options;
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const sign = isNegative ? '-' : '';

  if (compact) {
    for (const { threshold, suffix } of CURRENCY_SUFFIXES) {
      if (abs >= threshold) {
        const scaled = abs / threshold;
        return `${sign}$${scaled.toFixed(decimals)}${suffix}`;
      }
    }
  }

  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return `${sign}$${formatted}`;
}

export function formatPercent(ratio: number, decimals = 1): string {
  if (!Number.isFinite(ratio)) {
    return '0.0%';
  }
  return `${(ratio * 100).toFixed(decimals)}%`;
}

export function clampCreditScore(score: number): number {
  if (!Number.isFinite(score)) {
    return CREDIT_SCORE_MIN;
  }
  return Math.max(CREDIT_SCORE_MIN, Math.min(CREDIT_SCORE_MAX, score));
}

export function formatCreditScore(score: number): string {
  return String(Math.round(clampCreditScore(score)));
}

export function getCreditTier(score: number): CreditTier {
  const clamped = Math.round(clampCreditScore(score));
  if (clamped >= 800) return 'Exceptional';
  if (clamped >= 740) return 'Very Good';
  if (clamped >= 670) return 'Good';
  if (clamped >= 580) return 'Fair';
  return 'Poor';
}

export function isWinConditionMet(totalDebt: number, creditScore: number): boolean {
  return (
    Number.isFinite(totalDebt) &&
    Number.isFinite(creditScore) &&
    totalDebt >= WIN_DEBT_TARGET &&
    creditScore >= MIN_WIN_CREDIT_SCORE
  );
}
