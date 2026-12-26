import { motion } from 'framer-motion';
import {
  formatCreditScore,
  formatCurrency,
  formatPercent,
} from '../engine/format';
import {
  CREDIT_SCORE_MAX,
  CREDIT_SCORE_MIN,
  MIN_WIN_CREDIT_SCORE,
  WIN_DEBT_TARGET,
  type ActivityLogEntry,
  type CreditTier,
  type GameStats,
  type StatementSummary,
  type UtilizationZone,
} from '../engine/types';
import {
  csDeltaPopVariants,
  pixelTransformTemplate,
} from '../styles/animations';

export interface ReceiptHudProps {
  stats: GameStats;
  log: readonly ActivityLogEntry[];
  lastStatementSummary: StatementSummary | null;
}

const ZONE_META: Record<
  UtilizationZone,
  { label: string; className: string }
> = {
  inactive: { label: 'INACTIVE 0%', className: 'util-stamp--stagnant' },
  sweetspot: { label: 'SWEET 1-14%', className: 'util-stamp--sweet' },
  healthy: { label: 'OK 15-29%', className: 'util-stamp--healthy' },
  warning: { label: 'WARN 30-74%', className: 'util-stamp--high' },
  danger: { label: 'DANGER 75%+', className: 'util-stamp--critical' },
};

function getTierBadgeClass(tier: CreditTier): string {
  switch (tier) {
    case 'Poor':
      return 'bureau-stamp--poor';
    case 'Fair':
      return 'bureau-stamp--fair';
    case 'Good':
    case 'Very Good':
    case 'Exceptional':
      return 'bureau-stamp--good';
  }
}

function getTierShortLabel(tier: CreditTier): string {
  switch (tier) {
    case 'Very Good':
      return 'V.GOOD';
    case 'Exceptional':
      return 'EXCEPT';
    default:
      return tier.toUpperCase();
  }
}

function formatProjectedDelta(projected: number): string {
  const rounded = Math.round(projected);
  if (rounded > 0) {
    return `EST +${rounded}`;
  }
  if (rounded < 0) {
    return `EST ${rounded}`;
  }
  return 'EST 0';
}

function formatInflation(mult: number): string {
  const rounded = Number(mult.toFixed(2));
  return Number.isInteger(rounded) ? `${rounded.toFixed(1)}x` : `${rounded}x`;
}

export function ReceiptHud({
  stats,
  log,
  lastStatementSummary,
}: ReceiptHudProps) {
  const zone = ZONE_META[stats.utilizationZone];
  const debtBarPct =
    stats.totalDebt > 0
      ? Math.min(100, Math.max(1, Math.round(stats.winProgress * 100)))
      : 0;

  const scorePct = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        ((stats.creditScore - CREDIT_SCORE_MIN) /
          (CREDIT_SCORE_MAX - CREDIT_SCORE_MIN)) *
          100,
      ),
    ),
  );
  const floorPct = Math.round(
    ((MIN_WIN_CREDIT_SCORE - CREDIT_SCORE_MIN) /
      (CREDIT_SCORE_MAX - CREDIT_SCORE_MIN)) *
      100,
  );

  const recentLog = log.slice(-2);
  const meetsScoreWin = stats.creditScore >= MIN_WIN_CREDIT_SCORE;
  const projectedRounded = Math.round(stats.projectedBaseDelta);
  const showDeltaPop =
    lastStatementSummary !== null && lastStatementSummary.finalDelta !== 0;

  return (
    <aside className="receipt-zone" aria-label="Ledger Receipt and Credit Bureau">
      {/* Thermal Receipt */}
      <div className="thermal-receipt">
        <div className="receipt-head">LEDGER RECEIPT</div>

        <div className="receipt-row receipt-row--debt">
          <span>DEBT</span>
          <span>{formatCurrency(stats.totalDebt)}</span>
        </div>

        <div className="receipt-row">
          <span>GOAL</span>
          <span>{formatCurrency(WIN_DEBT_TARGET)}</span>
        </div>

        <div
          className="receipt-progress-track"
          title={`Win Debt Progress: ${(stats.winProgress * 100).toFixed(4)}%`}
        >
          <div
            className="receipt-progress-fill"
            style={{ width: `${debtBarPct}%` }}
          />
        </div>

        <div
          className="receipt-util-group"
          data-tutorial-target="util-meter"
        >
          <div className="receipt-row receipt-row--util">
            <span>UTIL</span>
            <span>{formatPercent(stats.utilization, 1)}</span>
          </div>

          <div className="receipt-zone-row">
            <span className={`util-stamp ${zone.className}`}>{zone.label}</span>
            <span className="receipt-lim-tag">
              LIM {formatCurrency(stats.totalCreditLimit, { decimals: 0 })}
            </span>
          </div>
        </div>

        <div className="receipt-row receipt-row--power">
          <span>SELL PWR</span>
          <span>
            {stats.sellPower.toFixed(2)}x
            {stats.perkFlipMultiplier > 1.001
              ? ` (${stats.effectiveFlipMultiplier.toFixed(1)}x)`
              : ''}
          </span>
        </div>

        {stats.inflationMultiplier > 1 && (
          <div
            className="receipt-row receipt-row--inflation"
            title="5-Cycle Inflation scales trolley item sticker prices every 5 billing cycles"
          >
            <span>INFLATION</span>
            <span className="receipt-infl-val">
              {formatInflation(stats.inflationMultiplier)}
            </span>
          </div>
        )}

        {/* Latest 2-line ledger log */}
        <div className="receipt-log" aria-label="Recent Ledger Activity">
          {recentLog.length === 0 ? (
            <div className="receipt-log-line">READY FOR SWIPES...</div>
          ) : (
            recentLog.map((entry) => (
              <div
                key={entry.id}
                className={`receipt-log-line receipt-log-line--${entry.tone}`}
                title={entry.message}
              >
                &gt; {entry.message}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Credit Bureau Meter */}
      <div className="bureau-box" data-tutorial-target="bureau-score">
        <div className="bureau-header">
          <span>BUREAU</span>
          <span className={`bureau-stamp ${getTierBadgeClass(stats.creditTier)}`}>
            {getTierShortLabel(stats.creditTier)}
          </span>
        </div>

        <div className="bureau-score-row">
          <div className="bureau-score-main">
            <span className="bureau-score-num">
              {formatCreditScore(stats.creditScore)}
            </span>
            {showDeltaPop && (
              <motion.span
                key={`cs-delta-${lastStatementSummary.cycleNumber}`}
                className={`bureau-delta-pop ${
                  lastStatementSummary.finalDelta > 0
                    ? 'bureau-delta-pop--up'
                    : 'bureau-delta-pop--down'
                }`}
                variants={csDeltaPopVariants}
                initial="hidden"
                animate="visible"
                transformTemplate={pixelTransformTemplate}
                aria-live="polite"
              >
                {lastStatementSummary.finalDelta > 0
                  ? `+${lastStatementSummary.finalDelta}`
                  : `${lastStatementSummary.finalDelta}`}
              </motion.span>
            )}
          </div>

          <div
            className="bureau-cycle-meta"
            title={`Estimated base Credit Score change at cycle close (Scale ${stats.balanceScale.toFixed(2)}x, before Luck roll)`}
          >
            <span
              className={`bureau-est ${
                projectedRounded > 0
                  ? 'bureau-est--up'
                  : projectedRounded < 0
                    ? 'bureau-est--down'
                    : 'bureau-est--flat'
              }`}
            >
              {formatProjectedDelta(stats.projectedBaseDelta)}
            </span>
            <span className="bureau-scale-tag">
              SCALE {stats.balanceScale.toFixed(2)}x
            </span>
          </div>
        </div>

        <div
          className="bureau-bar"
          title={`Credit Score ${formatCreditScore(stats.creditScore)} / 850 (Good+ win threshold: 670)`}
        >
          <div
            className={`bureau-fill ${
              meetsScoreWin
                ? 'bureau-fill--good'
                : stats.creditScore >= 580
                  ? 'bureau-fill--fair'
                  : 'bureau-fill--poor'
            }`}
            style={{ width: `${scorePct}%` }}
          />
          <div
            className="bureau-notch"
            style={{ left: `${floorPct}%` }}
            aria-hidden="true"
          />
        </div>

        <div className="bureau-scale-row">
          <span>{CREDIT_SCORE_MIN}</span>
          <span className={meetsScoreWin ? 'bureau-670--ok' : 'bureau-670--need'}>
            MIN {MIN_WIN_CREDIT_SCORE}
          </span>
          <span>{CREDIT_SCORE_MAX}</span>
        </div>
      </div>
    </aside>
  );
}
