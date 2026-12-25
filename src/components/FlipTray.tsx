import { formatCurrency } from '../engine/format';
import { getItemFlipCash } from '../engine/simulation';
import type { GameState, GameStats, InventoryItem } from '../engine/types';

export interface FlipTrayProps {
  state: GameState;
  stats: GameStats;
  onSell: (instanceId: string) => void;
  onSellAll: () => void;
}

function formatCompactPayout(amount: number): string {
  if (amount < 1000 && Number.isInteger(amount)) {
    return `$${amount}`;
  }
  return formatCurrency(amount, { decimals: amount >= 1000 ? 1 : 2 });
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
    <section className="flip-tray" aria-label="Flip Tray">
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

          const payout = getItemFlipCash(item, state);
          return (
            <button
              key={item.instanceId}
              type="button"
              className={`flip-slot flip-slot--filled flip-slot--${item.rarity}`}
              disabled={state.status !== 'running'}
              onClick={() => onSell(item.instanceId)}
              title={`Flip ${item.name} for ${formatCurrency(payout)}`}
            >
              <span className="flip-slot-name">{item.shortLabel}</span>
              <span className="flip-slot-cash">
                +{formatCompactPayout(payout)}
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
            ? `FLIP ALL (+${formatCompactPayout(totalFlipCash)})`
            : 'FLIP ALL'}
        </button>
      </div>
    </section>
  );
}
