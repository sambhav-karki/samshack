import { useState, type FormEvent } from 'react';
import { formatCurrency, formatPercent } from '../engine/format';
import {
  computeCardPaymentAmount,
  getCardMinimumPayment,
} from '../engine/simulation';
import type {
  CreditCard,
  GameState,
  GameStats,
  PayCardMode,
} from '../engine/types';
import { CardSprite } from './CardSprite';

export interface PayTerminalProps {
  state: GameState;
  stats: GameStats;
  activeCard: CreditCard | undefined;
  onPay: (cardId: string, mode: PayCardMode, customAmount?: number) => void;
  onSelectCard: (cardId: string) => void;
  onToggleAutopay: (cardId: string) => void;
}

function formatBtnMoney(amount: number): string {
  if (amount <= 0) {
    return '$0';
  }
  if (amount < 1000 && Number.isInteger(amount)) {
    return `$${amount}`;
  }
  if (amount < 1000) {
    return formatCurrency(amount, { decimals: 2 });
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

export function PayTerminal({
  state,
  stats,
  activeCard,
  onPay,
  onSelectCard,
  onToggleAutopay,
}: PayTerminalProps) {
  const [customInput, setCustomInput] = useState<string>('');

  if (!activeCard) {
    return (
      <section className="pay-terminal" aria-label="Card Pay Terminal">
        <div className="panel-head">
          <span>CARD TERMINAL</span>
        </div>
        <div className="terminal-empty">NO ACTIVE CARD</div>
      </section>
    );
  }

  const cardIdx = state.cards.findIndex((c) => c.id === activeCard.id);
  const cardCount = state.cards.length;

  const cardUtil =
    activeCard.creditLimit > 0
      ? Math.max(0, Math.min(1, activeCard.balance / activeCard.creditLimit))
      : 0;
  const cardUtilPct = Math.round(cardUtil * 100);

  const cycleRatio = stats.billingCycleProgress;
  const cyclePct = Math.round(cycleRatio * 100);
  const secondsLeft = Math.max(0, Math.ceil(stats.billingCycleRemaining));

  const requiredMin = getCardMinimumPayment(activeCard);
  const minPayAmount = computeCardPaymentAmount(state, activeCard.id, 'min');
  const sweetPayAmount = computeCardPaymentAmount(
    state,
    activeCard.id,
    'sweetspot',
  );
  const parsedCustom = Number(customInput);
  const validCustomAmount =
    customInput.trim() !== '' &&
    Number.isFinite(parsedCustom) &&
    parsedCustom > 0
      ? computeCardPaymentAmount(state, activeCard.id, 'custom', parsedCustom)
      : 0;

  const isRunning = state.status === 'running';
  const canPayMin = isRunning && minPayAmount > 0;
  const canPaySweet = isRunning && sweetPayAmount > 0;
  const canPayCustom = isRunning && validCustomAmount > 0;

  const handleCycleCard = (delta: number) => {
    if (cardCount <= 1) return;
    const nextIdx = (cardIdx + delta + cardCount) % cardCount;
    onSelectCard(state.cards[nextIdx].id);
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canPayCustom) return;
    onPay(activeCard.id, 'custom', parsedCustom);
    setCustomInput('');
  };

  return (
    <section className="pay-terminal" aria-label="Card Pay Terminal">
      <div className="panel-head">
        <span>CARD TERMINAL</span>
        {cardCount > 1 ? (
          <div className="card-switcher">
            <button
              type="button"
              className="mini-nav-btn"
              onClick={() => handleCycleCard(-1)}
              aria-label="Previous card"
            >
              &lt;
            </button>
            <span className="card-switcher-idx">
              {cardIdx + 1}/{cardCount}
            </span>
            <button
              type="button"
              className="mini-nav-btn"
              onClick={() => handleCycleCard(1)}
              aria-label="Next card"
            >
              &gt;
            </button>
          </div>
        ) : (
          <span className="panel-head-sub">
            {formatPercent(activeCard.apr, 0)} APR
          </span>
        )}
      </div>

      {/* Upper bay: exact 96x60 CardSprite + balance/limit & cycle telemetry */}
      <div className="terminal-card-bay">
        <div
          className="terminal-card-slot"
          data-tutorial-target="starter-card"
        >
          <CardSprite card={activeCard} size="standard" active />
        </div>

        <div className="terminal-card-info">
          <div className="terminal-stat-line">
            <span className="terminal-stat-k">BAL</span>
            <span className="terminal-stat-v terminal-stat-v--debt">
              {formatCurrency(activeCard.balance)}
            </span>
          </div>
          <div className="terminal-stat-line">
            <span className="terminal-stat-k">LIM</span>
            <span className="terminal-stat-v">
              {formatCurrency(activeCard.creditLimit)}
            </span>
          </div>

          <div className="terminal-bar-group">
            <div className="terminal-bar-label">
              <span>CARD UTIL</span>
              <span>{formatPercent(cardUtil, 0)}</span>
            </div>
            <div className="px-bar-track">
              <div
                className={`px-bar-fill ${
                  cardUtil > 0.3
                    ? 'px-bar-fill--danger'
                    : cardUtil >= 0.01 && cardUtil <= 0.14
                      ? 'px-bar-fill--good'
                      : 'px-bar-fill--brass'
                }`}
                style={{ width: `${cardUtilPct}%` }}
              />
            </div>
          </div>

          <div className="terminal-bar-group">
            <div className="terminal-bar-label">
              <span>
                {activeCard.delinquentCycles > 0 ? 'PAST DUE!' : 'BILL CYCLE'}
              </span>
              <span>{secondsLeft}s</span>
            </div>
            <div className="px-bar-track">
              <div
                className={`px-bar-fill ${
                  activeCard.delinquentCycles > 0
                    ? 'px-bar-fill--danger'
                    : 'px-bar-fill--brass'
                }`}
                style={{ width: `${cyclePct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Lower countertop PAY CARD keypad */}
      <div className="terminal-pay-box">
        <div className="terminal-pay-head">
          <span
            className="terminal-pay-oblig"
            title={`Statement obligations: Min payment ${formatCurrency(requiredMin)} due at close, plus ${formatCurrency(activeCard.cycleFee)} cycle fee`}
          >
            MIN {formatBtnMoney(requiredMin)} · FEE{' '}
            {formatBtnMoney(activeCard.cycleFee)}
          </span>
          <span className="terminal-pay-cb">
            CB {formatPercent(activeCard.cashbackRate + stats.cashbackBonus, 1)}
          </span>
        </div>

        <button
          type="button"
          data-tutorial-target="autopay-toggle"
          className={`px-btn px-btn-xs terminal-autopay-btn ${
            activeCard.autopayMin
              ? 'terminal-autopay-btn--on'
              : 'terminal-autopay-btn--off'
          }`}
          disabled={!isRunning}
          onClick={() => onToggleAutopay(activeCard.id)}
          title={
            activeCard.autopayMin
              ? 'Autopay ON: automatically pays minimum due from Cash at billing cycle close'
              : 'Autopay OFF: you must pay minimum due manually before cycle close or incur a late fee & -25 CS'
          }
        >
          <span>AUTOPAY: MIN</span>
          <span className="terminal-autopay-state">
            {activeCard.autopayMin ? '[ON]' : '[OFF]'}
          </span>
        </button>

        <div className="terminal-pay-presets">
          <button
            type="button"
            className="px-btn pay-preset-btn"
            disabled={!canPayMin}
            onClick={() => onPay(activeCard.id, 'min')}
            title="Pay minimum payment due on active card"
          >
            <span className="pay-btn-label">MIN</span>
            <span className="pay-btn-amt">{formatBtnMoney(minPayAmount)}</span>
          </button>

          <button
            type="button"
            className={`px-btn pay-preset-btn ${
              stats.utilization > 0.14 && canPaySweet
                ? 'px-btn-good'
                : 'px-btn-primary'
            }`}
            disabled={!canPaySweet}
            onClick={() => onPay(activeCard.id, 'sweetspot')}
            title="Pay down to the 1%–14% utilization sweet spot for fastest Credit Score gain"
          >
            <span className="pay-btn-label">SWEET 8%</span>
            <span className="pay-btn-amt">
              {formatBtnMoney(sweetPayAmount)}
            </span>
          </button>
        </div>

        <form className="terminal-custom-form" onSubmit={handleCustomSubmit}>
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            className="px-input custom-pay-input"
            placeholder="CUSTOM $"
            aria-label="Custom payment amount"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            disabled={!isRunning || activeCard.balance <= 0 || state.cash <= 0}
          />
          <button
            type="submit"
            className="px-btn px-btn-primary custom-pay-btn"
            disabled={!canPayCustom}
          >
            PAY
          </button>
        </form>
      </div>
    </section>
  );
}
