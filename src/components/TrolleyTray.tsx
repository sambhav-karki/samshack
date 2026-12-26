import { formatCurrency } from '../engine/format';
import { getItemFlipCash } from '../engine/simulation';
import {
  TROLLEY_ITEM_WIDTH,
  TROLLEY_TRACK_WIDTH,
  type CreditCard,
  type GameState,
  type PerkEffect,
  type TrolleyItemInstance,
} from '../engine/types';
import { ItemIcon } from './ItemIcon';

export interface TrolleyTrayProps {
  state: GameState;
  activeCard: CreditCard | undefined;
  paused: boolean;
  onBuy: (instanceId: string) => void;
}

function formatTilePrice(amount: number): string {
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

function formatCompactPerk(perk: PerkEffect): string {
  switch (perk.kind) {
    case 'sell_power':
      return `+${Number(perk.amount.toFixed(2))}x PWR`;
    case 'credit_limit_flat':
      return `+$${Math.round(perk.amount)} LIM`;
    case 'credit_limit_pct':
      return `+${Math.round(perk.amount * 100)}% LIM`;
    case 'luck':
      return `+${Math.round(perk.amount * 100)}% LCK`;
    case 'auto_flipper':
      return `AUTO +${Number(perk.amount.toFixed(2))}`;
    case 'cs_multiplier':
      return `+${Math.round(perk.amount * 100)}% CS`;
    case 'flip_multiplier':
      return `+${Math.round(perk.amount * 100)}% FLP`;
    case 'cashback_bonus':
      return `+${Number((perk.amount * 100).toFixed(1))}% CB`;
  }
}

export function TrolleyTray({
  state,
  activeCard,
  paused,
  onBuy,
}: TrolleyTrayProps) {
  const remainingCredit = activeCard
    ? Math.max(0, activeCard.creditLimit - activeCard.balance)
    : 0;
  const inventoryFull = state.inventory.length >= state.maxInventory;
  const beltShift = Math.round((state.elapsedSeconds * 32) % 16);

  return (
    <section
      className="trolley-shell"
      aria-label="Trolley Conveyor"
      data-tutorial-target="trolley-tray"
    >
      <div className="trolley-header">
        <span className="trolley-title">
          TROLLEY CONVEYOR {paused ? '[PAUSED]' : ''}
        </span>
        <span className="trolley-avail">
          AVAIL {formatCurrency(remainingCredit)}
          {inventoryFull ? ' · TRAY FULL' : ''}
        </span>
      </div>

      <div
        className="trolley-track"
        style={{
          width: `${TROLLEY_TRACK_WIDTH}px`,
          height: '82px',
        }}
      >
        {/* Top conveyor guide rail */}
        <div
          className="trolley-belt-rail trolley-belt-rail--top"
          style={{ backgroundPosition: `${-beltShift}px 0px` }}
          aria-hidden="true"
        />

        {/* Sidescrolling items snapped to whole virtual pixels */}
        {state.trolley.map((item: TrolleyItemInstance) => {
          const leftPx = Math.round(item.x);
          const isSellable = item.resaleRatio > 0;
          const exceedsCredit = item.cost > remainingCredit + 1e-9;
          const blockedByTray = isSellable && inventoryFull;
          const disabled =
            state.status !== 'running' || exceedsCredit || blockedByTray;
          const estSell = isSellable ? getItemFlipCash(item, state) : 0;
          const isProfit = isSellable && estSell >= item.cost;

          return (
            <button
              key={item.instanceId}
              type="button"
              className={`trolley-item trolley-item--${item.rarity}${
                disabled ? ' trolley-item--disabled' : ''
              }${item.perk ? ' trolley-item--perk' : ''}`}
              style={{
                left: `${leftPx}px`,
                width: `${TROLLEY_ITEM_WIDTH}px`,
              }}
              disabled={disabled}
              onClick={() => onBuy(item.instanceId)}
              title={`${item.name} — Buy ${formatCurrency(item.cost)}${
                item.perk ? ` (${item.perk.label})` : ''
              }${
                isSellable
                  ? ` · Est. Sell ${formatCurrency(estSell)} (${
                      isProfit ? 'PROFIT' : 'LOSS'
                    })`
                  : ''
              }`}
            >
              <span className={`trolley-rarity-bar rarity-${item.rarity}`} />
              <span className="trolley-item-label">{item.shortLabel}</span>
              <span className="trolley-item-mid">
                <ItemIcon itemId={item.templateId} name={item.name} size={16} />
                <span className="trolley-item-cost">
                  {formatTilePrice(item.cost)}
                </span>
              </span>
              <span
                className={`trolley-item-badge ${
                  isSellable
                    ? isProfit
                      ? 'trolley-item-badge--profit'
                      : 'trolley-item-badge--loss'
                    : 'trolley-item-badge--perk'
                }`}
              >
                {isSellable
                  ? `->${formatTilePrice(estSell)}`
                  : item.perk
                    ? formatCompactPerk(item.perk)
                    : 'PERK'}
              </span>
            </button>
          );
        })}

        {/* Bottom animated pixel conveyor belt ticks */}
        <div
          className="trolley-belt-rail trolley-belt-rail--bottom"
          style={{ backgroundPosition: `${-beltShift}px 0px` }}
          aria-hidden="true"
        />
      </div>
    </section>
  );
}
