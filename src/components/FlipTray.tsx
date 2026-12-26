import { formatCurrency } from '../engine/format';
import { getItemFlipCash } from '../engine/simulation';
import type { GameState, GameStats, InventoryItem } from '../engine/types';
import { ItemIcon } from './ItemIcon';

export interface FlipTrayProps {
  state: GameState;
  stats: GameStats;
  onSell: (instanceId: string) => void;
  onSellAll: () => void;
}

function formatCompactPrice(amount: number): string {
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

export function FlipTray({
  state,
  stats,
  onSell,
  onSellAll,
}: FlipTrayProps) {
  const slotCount = Math.max(state.maxInventory, state.inventory.length);
  const totalFlipCash = state.inventory.reduce(
    (sum, item) => sum + getItemFlipCash(item, state),
    0,
  );
  const canFlipAll = state.status === 'running' && state.inventory.length > 0;

  return (
    <section
      className="flip-tray"
      aria-label="Flip Tray"
      data-tutorial-target="flip-tray"
    >
      <div className="panel-head">
        <span>
          FLIP TRAY {state.inventory.length}/{state.maxInventory}
        </span>
        {stats.autoFlipRate > 0 ? (
          <span className="auto-flip-badge">
            AUTO {stats.autoFlipRate.toFixed(1)}/s
          </span>
        ) : (
          <span className="panel-head-sub">
            {stats.effectiveFlipMultiplier.toFixed(2)}x
          </span>
        )}
      </div>

      <div className="flip-grid">
        {Array.from({ length: slotCount }, (_, idx) => {
          const item: InventoryItem | undefined = state.inventory[idx];
          if (!item) {
            return (
              <div
                key={`empty-${idx}`}
                className="flip-slot flip-slot--empty"
                aria-hidden="true"
              >
                <span className="flip-slot-dot">·</span>
              </div>
            );
          }

          const sellCash = getItemFlipCash(item, state);
          const isProfit = sellCash >= item.costPaid;

          return (
            <button
              key={item.instanceId}
              type="button"
              className={`flip-slot flip-slot--filled flip-slot--${item.rarity} ${
                isProfit ? 'flip-slot--profit' : 'flip-slot--loss'
              }`}
              disabled={state.status !== 'running'}
              onClick={() => onSell(item.instanceId)}
              title={`Flip ${item.name} — Paid ${formatCurrency(item.costPaid)} · Sell ${formatCurrency(sellCash)} (${isProfit ? 'PROFIT' : 'LOSS'})`}
            >
              <span className="flip-slot-icon">
                <ItemIcon itemId={item.templateId} name={item.name} size={16} />
              </span>
              <span className="flip-slot-prices">
                <span className="flip-slot-paid">
                  PD {formatCompactPrice(item.costPaid)}
                </span>
                <span
                  className={`flip-slot-cash ${
                    isProfit ? 'flip-slot-cash--profit' : 'flip-slot-cash--loss'
                  }`}
                >
                  +{formatCompactPrice(sellCash)}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flip-footer">
        <button
          type="button"
          className="px-btn px-btn-good flip-all-btn"
          disabled={!canFlipAll}
          onClick={onSellAll}
        >
          {canFlipAll
            ? `FLIP ALL (+${formatCompactPrice(totalFlipCash)})`
            : 'FLIP ALL'}
        </button>
      </div>
    </section>
  );
}
