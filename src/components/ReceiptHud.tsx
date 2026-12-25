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
  type UtilizationZone,
} from '../engine/types';

export interface ReceiptHudProps {
  stats: GameStats;
  log: readonly ActivityLogEntry[];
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

function formatCsRate(rate: number): string {
  if (Math.abs(rate) < 0.005) {
    return '0.0/s';
  }
  const sign = rate > 0 ? '+' : '';
  return `${sign}${rate.toFixed(1)}/s`;
}

export function ReceiptHud({ stats, log }: ReceiptHudProps) {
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

        <div className="receipt-row receipt-row--power">
          <span>SELL PWR</span>
          <span>
            {stats.sellPower.toFixed(2)}x
            {stats.perkFlipMultiplier > 1.001
              ? ` (${stats.effectiveFlipMultiplier.toFixed(1)}x)`
              : ''}
          </span>
        </div>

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
      <div className="bureau-box">
        <div className="bureau-header">
          <span>BUREAU</span>
          <span className={`bureau-stamp ${getTierBadgeClass(stats.creditTier)}`}>
            {getTierShortLabel(stats.creditTier)}
          </span>
        </div>

        <div className="bureau-score-row">
          <span className="bureau-score-num">
            {formatCreditScore(stats.creditScore)}
          </span>
          <span
            className={`bureau-rate ${
              stats.csRatePerSecond > 0.005
                ? 'bureau-rate--up'
                : stats.csRatePerSecond < -0.005
                  ? 'bureau-rate--down'
                  : 'bureau-rate--flat'
            }`}
          >
            {formatCsRate(stats.csRatePerSecond)}
          </span>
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
            670+ GOOD
          </span>
          <span>{CREDIT_SCORE_MAX}</span>
        </div>
      </div>
    </aside>
  );
}
