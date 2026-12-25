import { motion } from 'framer-motion';
import { formatCurrency, formatPercent } from '../engine/format';
import type { StatementSummary } from '../engine/types';
import {
  pixelTransformTemplate,
  statementStampVariants,
} from '../styles/animations';

export interface StatementStampProps {
  summary: StatementSummary;
}

function formatCompactMoney(amount: number): string {
  if (amount <= 0) {
    return '$0';
  }
  if (amount < 1000 && Number.isInteger(amount)) {
    return `$${amount}`;
  }
  if (amount < 1000) {
    return formatCurrency(amount, { decimals: 0 });
  }
  const scaled =
    amount >= 1e12
      ? amount / 1e12
      : amount >= 1e9
        ? amount / 1e9
        : amount >= 1e6
          ? amount / 1e6
          : amount / 1e3;
  return formatCurrency(amount, { decimals: scaled >= 100 ? 0 : 1 });
}

function formatOutcomeBadge(delta: number): {
  label: string;
  toneClass: string;
} {
  if (delta > 0) {
    return {
      label: `+${delta} CS`,
      toneClass: 'stmt-outcome--pos',
    };
  }
  if (delta < 0) {
    return {
      label: `${delta} CS`,
      toneClass: 'stmt-outcome--neg',
    };
  }
  return {
    label: '0 CS',
    toneClass: 'stmt-outcome--flat',
  };
}

export function StatementStamp({ summary }: StatementStampProps) {
  const outcome = formatOutcomeBadge(summary.finalDelta);
  const showFees = summary.cycleFeesCharged > 0;
  const showAutopay = summary.autopayPaid > 0;
  const hasMissed = summary.missedPayments > 0;

  return (
    <motion.div
      className="statement-stamp"
      role="status"
      aria-live="polite"
      aria-label={`Billing cycle ${summary.cycleNumber} closed: ${outcome.label}`}
      variants={statementStampVariants}
      initial="hidden"
      animate="visible"
      transformTemplate={pixelTransformTemplate}
    >
      <div className="stmt-header">
        <span className="stmt-cycle-title">
          CYCLE #{summary.cycleNumber} CLOSED
        </span>
        <span className={`stmt-outcome ${outcome.toneClass}`}>
          {outcome.label}
        </span>
      </div>

      <div className="stmt-body">
        <div className="stmt-reason">{summary.reason.toUpperCase()}</div>

        <div className="stmt-metrics-row">
          <span className="stmt-metric">
            UTIL {formatPercent(summary.utilization, 1)}
          </span>
          <span className="stmt-metric">
            SCALE {summary.balanceScale.toFixed(2)}x
          </span>
        </div>

        {(showFees || showAutopay) && (
          <div className="stmt-settlement-row">
            {showFees && (
              <span className="stmt-settle-chip">
                FEE {formatCompactMoney(summary.cycleFeesCharged)}
              </span>
            )}
            {showAutopay && (
              <span className="stmt-settle-chip stmt-settle-chip--auto">
                AUTO {formatCompactMoney(summary.autopayPaid)}
              </span>
            )}
          </div>
        )}

        {hasMissed && (
          <div className="stmt-missed-bar">
            MISSED -{summary.missedPaymentPenalty}!
            {summary.lateFeesCharged > 0
              ? ` +${formatCompactMoney(summary.lateFeesCharged)}`
              : ''}
          </div>
        )}

        <div
          className={`stmt-luck-bar ${
            summary.luckTriggered ? 'stmt-luck-bar--hit' : 'stmt-luck-bar--none'
          }`}
        >
          {summary.luckTriggered
            ? `LUCK ${summary.luckMultiplier.toFixed(2)}x!`
            : 'LUCK: NONE'}
        </div>
      </div>
    </motion.div>
  );
}
