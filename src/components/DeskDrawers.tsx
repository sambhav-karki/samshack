import { SHAMSHACK_CATALOG } from '../data';
import {
  formatCreditScore,
  formatCurrency,
  formatPercent,
} from '../engine/format';
import {
  getCardMinimumPayment,
  getUpgradeCost,
} from '../engine/simulation';
import type { GameState, GameStats, PerkStack } from '../engine/types';
import { CardSprite } from './CardSprite';

export type DrawerTab = 'CARDS' | 'UPGRADES' | 'PERKS';

export interface DeskDrawersProps {
  activeDrawer: DrawerTab;
  state: GameState;
  stats: GameStats;
  onSelectCard: (cardId: string) => void;
  onUnlockCard: (templateId: string) => void;
  onToggleAutopay: (cardId: string) => void;
  onBuyUpgrade: (upgradeId: string) => void;
  onCloseDrawer: () => void;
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

function formatInflation(mult: number): string {
  const rounded = Number(mult.toFixed(2));
  return Number.isInteger(rounded) ? `${rounded.toFixed(1)}x` : `${rounded}x`;
}

function formatPerkStackTotal(perk: PerkStack): string {
  const total = perk.amountPerStack * perk.count;
  switch (perk.kind) {
    case 'sell_power':
      return `+${total.toFixed(2)}x PWR`;
    case 'credit_limit_flat':
      return `+${formatCompactMoney(total)} LIM`;
    case 'credit_limit_pct':
      return `+${Math.round(total * 100)}% LIM`;
    case 'luck':
      return `+${Math.round(total * 100)}% LUCK`;
    case 'auto_flipper':
      return `+${total.toFixed(2)}/s AUTO`;
    case 'cs_multiplier':
      return `+${Math.round(total * 100)}% CS`;
    case 'flip_multiplier':
      return `+${Math.round(total * 100)}% FLIP`;
    case 'cashback_bonus':
      return `+${Number((total * 100).toFixed(1))}% CB`;
  }
}

export function DeskDrawers({
  activeDrawer,
  state,
  stats,
  onSelectCard,
  onUnlockCard,
  onToggleAutopay,
  onBuyUpgrade,
  onCloseDrawer,
}: DeskDrawersProps) {
  const isRunning = state.status === 'running';

  if (activeDrawer === 'CARDS') {
    return (
      <section className="drawer-sheet" aria-label="Credit Cards Wallet">
        <div className="drawer-header">
          <span className="drawer-title">
            CREDIT LINES ({state.cards.length}/{SHAMSHACK_CATALOG.cards.length})
          </span>
          <div className="drawer-header-right">
            <span className="drawer-meta">
              CS {formatCreditScore(stats.creditScore)}
            </span>
            <button
              type="button"
              className="mini-nav-btn"
              onClick={onCloseDrawer}
            >
              DESK
            </button>
          </div>
        </div>

        <div className="cards-drawer-grid">
          {SHAMSHACK_CATALOG.cards.map((template) => {
            const ownedCard = state.cards.find(
              (c) => c.templateId === template.id,
            );
            const isOwned = Boolean(ownedCard);
            const isActive = ownedCard?.id === state.activeCardId;
            const canUnlock =
              !isOwned &&
              isRunning &&
              stats.creditScore + 1e-9 >= template.requiredCreditScore;
            const isLocked = !isOwned && !canUnlock;

            const spriteCard = ownedCard ?? template;
            const minDue = ownedCard
              ? getCardMinimumPayment(ownedCard)
              : template.baseMinPayment;
            const cycleFee = ownedCard ? ownedCard.cycleFee : template.cycleFee;

            return (
              <div
                key={template.id}
                className={`card-wallet-row${
                  isActive ? ' card-wallet-row--active' : ''
                }${canUnlock ? ' card-wallet-row--unlockable' : ''}${
                  isLocked ? ' card-wallet-row--locked' : ''
                }`}
              >
                <CardSprite
                  card={spriteCard}
                  size="compact"
                  active={isActive}
                  locked={isLocked}
                  onClick={
                    isOwned && !isActive
                      ? () => onSelectCard(ownedCard!.id)
                      : canUnlock
                        ? () => onUnlockCard(template.id)
                        : undefined
                  }
                />

                <div className="card-wallet-info">
                  <div className="card-wallet-top">
                    <span className="card-wallet-name" title={template.name}>
                      {template.shortName}
                    </span>
                    <span className="card-wallet-lim">
                      {formatCompactMoney(spriteCard.creditLimit)}
                    </span>
                  </div>

                  <div className="card-wallet-specs">
                    <span title="Minimum payment due at statement close">
                      MIN {formatCompactMoney(minDue)}
                    </span>
                    <span title="Flat billing cycle fee added every statement">
                      FEE {formatCompactMoney(cycleFee)}
                    </span>
                  </div>

                  <div className="card-wallet-action-row">
                    {isOwned && isActive && (
                      <span className="wallet-stamp wallet-stamp--active">
                        ACTIVE
                      </span>
                    )}
                    {isOwned && !isActive && (
                      <button
                        type="button"
                        className="px-btn px-btn-xs"
                        onClick={() => onSelectCard(ownedCard!.id)}
                      >
                        SWITCH
                      </button>
                    )}
                    {isOwned && ownedCard && (
                      <button
                        type="button"
                        className={`px-btn px-btn-xs autopay-chip ${
                          ownedCard.autopayMin
                            ? 'autopay-chip--on'
                            : 'autopay-chip--off'
                        }`}
                        disabled={!isRunning}
                        onClick={() => onToggleAutopay(ownedCard.id)}
                        title={`Toggle autopay minimum for ${ownedCard.name}`}
                      >
                        {ownedCard.autopayMin ? 'AUTO:ON' : 'AUTO:OFF'}
                      </button>
                    )}
                    {canUnlock && (
                      <button
                        type="button"
                        className="px-btn px-btn-xs px-btn-good"
                        onClick={() => onUnlockCard(template.id)}
                      >
                        OPEN!
                      </button>
                    )}
                    {isLocked && (
                      <span className="wallet-stamp wallet-stamp--locked">
                        REQ {template.requiredCreditScore} CS
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  if (activeDrawer === 'UPGRADES') {
    return (
      <section className="drawer-sheet" aria-label="Desk Upgrades">
        <div className="drawer-header">
          <span className="drawer-title">DESK UPGRADES</span>
          <div className="drawer-header-right">
            <span className="drawer-meta">
              CASH {formatCurrency(stats.cash)}
            </span>
            <button
              type="button"
              className="mini-nav-btn"
              onClick={onCloseDrawer}
            >
              DESK
            </button>
          </div>
        </div>

        <div className="upgrades-drawer-grid">
          {SHAMSHACK_CATALOG.upgrades.map((upgrade) => {
            const level = state.upgradeLevels[upgrade.id] ?? 0;
            const maxed = level >= upgrade.maxLevel;
            const cost = getUpgradeCost(upgrade, level);
            const scoreGated =
              upgrade.requiredCreditScore !== undefined &&
              stats.creditScore + 1e-9 < upgrade.requiredCreditScore;
            const canBuy =
              isRunning && !maxed && !scoreGated && stats.cash + 1e-9 >= cost;

            return (
              <div
                key={upgrade.id}
                className={`upgrade-row${maxed ? ' upgrade-row--maxed' : ''}${
                  scoreGated ? ' upgrade-row--locked' : ''
                }`}
                title={upgrade.description}
              >
                <div className="upgrade-top">
                  <span className="upgrade-name">{upgrade.name}</span>
                  <span className="upgrade-lvl">
                    LV {level}/{upgrade.maxLevel}
                  </span>
                </div>
                <div className="upgrade-bottom">
                  <span className="upgrade-effect">{upgrade.effect.label}</span>
                  {maxed ? (
                    <span className="wallet-stamp wallet-stamp--active">
                      MAX
                    </span>
                  ) : scoreGated ? (
                    <span className="wallet-stamp wallet-stamp--locked">
                      {upgrade.requiredCreditScore} CS
                    </span>
                  ) : (
                    <button
                      type="button"
                      className={`px-btn px-btn-xs ${
                        canBuy ? 'px-btn-primary' : ''
                      }`}
                      disabled={!canBuy}
                      onClick={() => onBuyUpgrade(upgrade.id)}
                    >
                      BUY {formatCompactMoney(cost)}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // PERKS drawer
  return (
    <section className="drawer-sheet" aria-label="Perks and Run Stats">
      <div className="drawer-header">
        <span className="drawer-title">PERKS &amp; LEDGER STATS</span>
        <div className="drawer-header-right">
          <span className="drawer-meta">{state.perks.length} ACTIVE</span>
          <button
            type="button"
            className="mini-nav-btn"
            onClick={onCloseDrawer}
          >
            DESK
          </button>
        </div>
      </div>

      <div className="perks-stats-grid">
        <div className="perk-stat-cell">
          <span className="perk-stat-k">SELL PWR</span>
          <span className="perk-stat-v">{stats.sellPower.toFixed(2)}x</span>
        </div>
        <div className="perk-stat-cell">
          <span className="perk-stat-k">FLIP MULT</span>
          <span className="perk-stat-v">
            {stats.effectiveFlipMultiplier.toFixed(2)}x
          </span>
        </div>
        <div className="perk-stat-cell">
          <span className="perk-stat-k">+CASHBACK</span>
          <span className="perk-stat-v perk-stat-v--good">
            +{formatPercent(stats.cashbackBonus, 1)}
          </span>
        </div>
        <div className="perk-stat-cell">
          <span className="perk-stat-k">LUCK</span>
          <span className="perk-stat-v">{stats.luck.toFixed(2)}x</span>
        </div>
        <div className="perk-stat-cell">
          <span className="perk-stat-k">AUTO-FLIP</span>
          <span className="perk-stat-v">{stats.autoFlipRate.toFixed(2)}/s</span>
        </div>
        <div className="perk-stat-cell">
          <span className="perk-stat-k">CS MULT</span>
          <span className="perk-stat-v">{stats.csMultiplier.toFixed(2)}x</span>
        </div>
        <div className="perk-stat-cell">
          <span className="perk-stat-k">INFLATION</span>
          <span
            className={`perk-stat-v${
              stats.inflationMultiplier > 1 ? ' perk-stat-v--danger' : ''
            }`}
          >
            {formatInflation(stats.inflationMultiplier)}
          </span>
        </div>
        <div className="perk-stat-cell">
          <span className="perk-stat-k">FLIPPED</span>
          <span className="perk-stat-v">{state.totalItemsFlipped}</span>
        </div>
        <div className="perk-stat-cell">
          <span className="perk-stat-k">TOTAL PAID</span>
          <span className="perk-stat-v">
            {formatCurrency(state.totalPaidOff)}
          </span>
        </div>
        <div className="perk-stat-cell">
          <span className="perk-stat-k">PEAK DEBT</span>
          <span className="perk-stat-v">{formatCurrency(stats.peakDebt)}</span>
        </div>
      </div>

      <div className="perks-list-wrap">
        {state.perks.length === 0 ? (
          <div className="perks-empty">
            NO STACKED PERKS YET — SWIPE RARE TROLLEY ITEMS OR BUY UPGRADES.
          </div>
        ) : (
          <div className="perks-list">
            {state.perks.map((perk) => (
              <div key={perk.id} className="perk-row">
                <span className="perk-row-name">{perk.name}</span>
                <span className="perk-row-count">x{perk.count}</span>
                <span className="perk-row-val">
                  {formatPerkStackTotal(perk)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
