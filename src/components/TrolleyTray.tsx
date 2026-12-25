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
  return formatCurrency(amount, { decimals: amount >= 1000 ? 1 : 0 });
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
      return `+${Math.round(perk.amount * 100)}% CB`;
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
    <section className="trolley-shell" aria-label="Trolley Conveyor">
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
          const exceedsCredit = item.cost > remainingCredit + 1e-9;
          const blockedByTray = item.baseValue > 0 && inventoryFull;
          const disabled =
            state.status !== 'running' || exceedsCredit || blockedByTray;
          const flipCash = item.baseValue > 0 ? getItemFlipCash(item, state) : 0;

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
              title={`${item.name} — Swipe ${formatCurrency(item.cost)}${
                item.perk ? ` (${item.perk.label})` : ''
              }${flipCash > 0 ? ` · Flips for ${formatCurrency(flipCash)}` : ''}`}
            >
              <span className={`trolley-rarity-bar rarity-${item.rarity}`} />
              <span className="trolley-item-label">{item.shortLabel}</span>
              <span className="trolley-item-cost">
                {formatTilePrice(item.cost)}
              </span>
              <span
                className={`trolley-item-badge ${
                  item.perk
                    ? 'trolley-item-badge--perk'
                    : 'trolley-item-badge--flip'
                }`}
              >
                {item.perk
                  ? formatCompactPerk(item.perk)
                  : `->${formatTilePrice(flipCash)}`}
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
