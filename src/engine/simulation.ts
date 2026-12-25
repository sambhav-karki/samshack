import {
  clampCreditScore,
  formatCreditScore,
  formatCurrency,
  getCreditTier,
  isWinConditionMet,
} from './format';
import { hashSeed, SeededRng } from './rng';
import {
  BILLING_CYCLE_SECONDS,
  DEFAULT_MAX_INVENTORY,
  DEFAULT_STARTING_CASH,
  DEFAULT_STARTING_CREDIT_SCORE,
  DEFAULT_STARTING_SELL_POWER,
  SAVE_SCHEMA_VERSION,
  TROLLEY_ITEM_WIDTH,
  TROLLEY_TRACK_WIDTH,
  WIN_DEBT_TARGET,
  type ActivityLogEntry,
  type CardTemplate,
  type CreditCard,
  type GameCatalog,
  type GameState,
  type GameStats,
  type InventoryItem,
  type ItemRarity,
  type PayCardMode,
  type PerkEffect,
  type PerkKind,
  type PerkStack,
  type StatementSummary,
  type TrolleyItemInstance,
  type TrolleyItemTemplate,
  type UpgradeTemplate,
  type UtilizationZone,
} from './types';

const MAX_TICK_DT = 0.25;
const DEFAULT_TROLLEY_SPEED = 32; // Virtual pixels per second across 448px track
const MAX_TROLLEY_ITEMS = 7;
const TROLLEY_MIN_GAP = 16;
const MAX_LOG_ENTRIES = 40;
const EPS = 1e-9;

// APR is scaled to real-time gameplay seconds (1 game year ~= 3600s) so interest is meaningful without punishing early runs.
const GAME_SECONDS_PER_APR_YEAR = 3600;
const SWEETSPOT_TARGET_UTILIZATION = 0.08;

const RARITY_BASE_WEIGHTS: Record<ItemRarity, number> = {
  common: 10,
  uncommon: 5,
  rare: 2.2,
  epic: 0.9,
  legendary: 0.35,
};

export const STARTER_CARD_TEMPLATE: CardTemplate = {
  id: 'shamshack-credit-builder',
  name: 'ShamShack Credit Builder',
  shortName: 'SHAM BUILDER',
  issuer: 'ShamShack Financial',
  tier: 'Starter',
  creditLimit: 100,
  apr: 0.2499,
  minPaymentRate: 0.05,
  billingCycleSeconds: 45,
  cashbackRate: 0.01,
  requiredCreditScore: 200,
  paletteKey: 'builder',
  assetPath: '/assets/cards/shamshack-credit-builder.png',
};

export const STARTER_FALLBACK_CATALOG: GameCatalog = {
  cards: [STARTER_CARD_TEMPLATE],
  items: [
    {
      id: 'instant-ramen-pack',
      name: 'Instant Ramen Pack',
      shortLabel: 'RAMEN',
      tier: 1,
      rarity: 'common',
      cost: 3,
      baseValue: 5,
      minCreditScore: 200,
      iconId: 'ramen',
      flavor: 'Salty noodles financed on revolving credit.',
    },
    {
      id: 'gas-station-lighter',
      name: 'Gas Station Lighter',
      shortLabel: 'LIGHTER',
      tier: 1,
      rarity: 'common',
      cost: 5,
      baseValue: 8,
      minCreditScore: 200,
      iconId: 'lighter',
      flavor: 'Clicks twice, flips fast at the flea market.',
    },
    {
      id: 'thrift-store-tshirt',
      name: 'Thrift Store T-Shirt',
      shortLabel: 'T-SHIRT',
      tier: 1,
      rarity: 'common',
      cost: 8,
      baseValue: 13,
      minCreditScore: 200,
      iconId: 'tshirt',
      flavor: 'Faded graphic tee with suspiciously high resale.',
    },
    {
      id: 'used-phone-charger',
      name: 'Used Phone Charger',
      shortLabel: 'CHARGER',
      tier: 1,
      rarity: 'common',
      cost: 12,
      baseValue: 19,
      minCreditScore: 200,
      iconId: 'charger',
      flavor: 'Charges only at a 42-degree angle.',
    },
    {
      id: 'cracked-headphones',
      name: 'Cracked Headphones',
      shortLabel: 'PHONES',
      tier: 1,
      rarity: 'uncommon',
      cost: 18,
      baseValue: 29,
      minCreditScore: 200,
      iconId: 'headphones',
      flavor: 'Left ear buzzes with pure entrepreneurial energy.',
    },
    {
      id: 'discount-sneakers',
      name: 'Discount Sneakers',
      shortLabel: 'SNEAKERS',
      tier: 1,
      rarity: 'uncommon',
      cost: 28,
      baseValue: 46,
      minCreditScore: 200,
      iconId: 'sneakers',
      flavor: 'Factory seconds that still flip for a tidy spread.',
    },
  ],
  upgrades: [
    {
      id: 'street-hustle',
      name: 'Street Hustle',
      description: 'Permanently boosts Sell Power by +0.20x per level.',
      baseCost: 35,
      costScaling: 1.75,
      maxLevel: 10,
      effect: {
        kind: 'sell_power',
        amount: 0.2,
        label: '+0.20x Sell Power',
      },
    },
    {
      id: 'auto-flip-rig',
      name: 'Auto-Flip Rig',
      description: 'Automatically flips 0.25 items per second per level.',
      baseCost: 60,
      costScaling: 2.0,
      maxLevel: 8,
      effect: {
        kind: 'auto_flipper',
        amount: 0.25,
        label: '+0.25/s Auto-Flip',
      },
    },
    {
      id: 'bureau-charm',
      name: 'Bureau Sweet-Talk',
      description: 'Boosts positive Credit Score gain speed by +25% per level.',
      baseCost: 50,
      costScaling: 1.85,
      maxLevel: 6,
      effect: {
        kind: 'cs_multiplier',
        amount: 0.25,
        label: '+25% CS Gain',
      },
    },
  ],
};

function roundCents(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  if (Math.abs(value) > 1e13) {
    return Math.round(value);
  }
  return Math.round(value * 100) / 100;
}

function finiteOrZero(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function appendLog(
  log: readonly ActivityLogEntry[],
  timestampSeconds: number,
  message: string,
  tone: ActivityLogEntry['tone'] = 'neutral',
  seq = 0,
): ActivityLogEntry[] {
  const entry: ActivityLogEntry = {
    id: `log-${Math.round(timestampSeconds * 1000)}-${seq}-${log.length}`,
    timestampSeconds,
    message,
    tone,
  };
  const next = [...log, entry];
  if (next.length > MAX_LOG_ENTRIES) {
    return next.slice(next.length - MAX_LOG_ENTRIES);
  }
  return next;
}

function instantiateCard(template: CardTemplate): CreditCard {
  return {
    id: template.id,
    templateId: template.id,
    name: template.name,
    shortName: template.shortName,
    issuer: template.issuer,
    tier: template.tier,
    balance: 0,
    creditLimit: template.creditLimit,
    apr: template.apr,
    minPaymentRate: template.minPaymentRate,
    billingCycleSeconds: template.billingCycleSeconds,
    cycleElapsedSeconds: 0,
    cashbackRate: template.cashbackRate,
    active: true,
    delinquentCycles: 0,
    paletteKey: template.paletteKey,
    assetPath: template.assetPath,
  };
}

function instantiateTrolleyItem(
  template: TrolleyItemTemplate,
  instanceId: string,
  x: number,
  speed = DEFAULT_TROLLEY_SPEED,
): TrolleyItemInstance {
  return {
    instanceId,
    templateId: template.id,
    name: template.name,
    shortLabel: template.shortLabel,
    rarity: template.rarity,
    cost: template.cost,
    baseValue: template.baseValue,
    perk: template.perk ? { ...template.perk } : undefined,
    iconId: template.iconId,
    x,
    speed,
  };
}

function sumPerkKind(perks: readonly PerkStack[], kind: PerkKind): number {
  let total = 0;
  for (const perk of perks) {
    if (perk.kind === kind) {
      total += perk.amountPerStack * perk.count;
    }
  }
  return finiteOrZero(total);
}

function applyPerkEffect(
  state: GameState,
  perkId: string,
  perkName: string,
  effect: PerkEffect,
): GameState {
  const existingIdx = state.perks.findIndex((p) => p.id === perkId);
  const nextPerks: PerkStack[] =
    existingIdx >= 0
      ? state.perks.map((p, idx) =>
          idx === existingIdx ? { ...p, count: p.count + 1 } : p,
        )
      : [
          ...state.perks,
          {
            id: perkId,
            name: perkName,
            kind: effect.kind,
            amountPerStack: effect.amount,
            count: 1,
          },
        ];

  let nextCards = state.cards;

  if (effect.kind === 'credit_limit_flat' && effect.amount !== 0) {
    const targetId =
      state.cards.find((c) => c.id === state.activeCardId && c.active)?.id ??
      state.cards.find((c) => c.active)?.id;

    if (targetId) {
      nextCards = state.cards.map((card) =>
        card.id === targetId
          ? {
              ...card,
              creditLimit: Math.max(
                1,
                roundCents(card.creditLimit + effect.amount),
              ),
            }
          : card,
      );
    }
  } else if (effect.kind === 'credit_limit_pct' && effect.amount !== 0) {
    const factor = Math.max(0.1, 1 + effect.amount);
    nextCards = state.cards.map((card) =>
      card.active
        ? {
            ...card,
            creditLimit: Math.max(1, roundCents(card.creditLimit * factor)),
          }
        : card,
    );
  }

  return {
    ...state,
    cards: nextCards,
    perks: nextPerks,
  };
}

export interface UtilizationBracketInfo {
  zone: UtilizationZone;
  baseDelta: number;
  reason: string;
}

export function getUtilizationBracket(
  utilization: number,
  totalDebt: number,
): UtilizationBracketInfo {
  const safeDebt = Math.max(0, finiteOrZero(totalDebt));
  const safeUtil = Math.max(0, finiteOrZero(utilization));

  if (safeDebt <= EPS || safeUtil < 0.01 - EPS) {
    return {
      zone: 'inactive',
      baseDelta: -2,
      reason: '0% Inactive',
    };
  }
  if (safeUtil < 0.15 - EPS) {
    return {
      zone: 'sweetspot',
      baseDelta: 6,
      reason: '1-14% Sweet Spot',
    };
  }
  if (safeUtil < 0.3 - EPS) {
    return {
      zone: 'healthy',
      baseDelta: 3,
      reason: '15-29% Healthy',
    };
  }
  if (safeUtil < 0.75 - EPS) {
    return {
      zone: 'warning',
      baseDelta: -5,
      reason: '30-74% Warning',
    };
  }
  return {
    zone: 'danger',
    baseDelta: -12,
    reason: '75%+ Danger',
  };
}

export function computeBalanceScale(totalDebt: number): number {
  const safeDebt = Math.max(0, finiteOrZero(totalDebt));
  return Math.max(0.35, Math.log10(Math.max(10, safeDebt)) - 1);
}

export function computeStatementLuckChance(luck: number): number {
  const safeLuck = Math.max(0.1, finiteOrZero(luck));
  const rawChance = 0.15 + Math.max(0, safeLuck - 1) * 0.2;
  return Math.max(0.05, Math.min(0.85, rawChance));
}

export function evaluateStatementClose(
  state: GameState,
  rng: SeededRng,
  closedAtSeconds = state.elapsedSeconds,
): StatementSummary {
  const stats = computeStats(state);
  const { zone, baseDelta, reason } = getUtilizationBracket(
    stats.utilization,
    stats.totalDebt,
  );
  const balanceScale = computeBalanceScale(stats.totalDebt);
  const luckChance = computeStatementLuckChance(stats.luck);
  const luckTriggered = rng.chance(luckChance);

  let luckMultiplier = 1.0;
  if (luckTriggered) {
    const luckFactor = Math.min(1, Math.max(0, (Math.max(1, stats.luck) - 1) / 4));
    const roll = rng.next();
    const t = Math.min(1, Math.max(0, 0.65 * luckFactor + 0.35 * roll));
    if (baseDelta > 0) {
      luckMultiplier = Math.min(
        2.0,
        Math.max(1.25, Math.round((1.25 + t * 0.75) * 100) / 100),
      );
    } else {
      luckMultiplier = Math.min(
        0.85,
        Math.max(0.5, Math.round((0.85 - t * 0.35) * 100) / 100),
      );
    }
  }

  const rawDelta =
    baseDelta > 0
      ? baseDelta * balanceScale * stats.csMultiplier * luckMultiplier
      : baseDelta * balanceScale * luckMultiplier;
  const roundedDelta = Math.round(rawDelta);
  const previousScore = clampCreditScore(state.creditScore);
  const newScore = clampCreditScore(previousScore + roundedDelta);
  const delta = newScore - previousScore;
  const finalDelta = delta === 0 ? 0 : delta;

  return {
    cycleNumber: Math.max(1, Math.floor(finiteOrZero(state.billingCycleNumber) || 1)),
    utilization: stats.utilization,
    utilizationZone: zone,
    balanceScale,
    luckTriggered,
    luckMultiplier,
    baseDelta,
    finalDelta,
    previousScore,
    newScore,
    reason,
    closedAtSeconds: Math.max(0, finiteOrZero(closedAtSeconds)),
  };
}

function getItemSpawnWeight(
  template: TrolleyItemTemplate,
  luck: number,
  activeCardLimit: number,
): number {
  const base = RARITY_BASE_WEIGHTS[template.rarity] ?? 5;
  const safeLuck = Math.max(1, luck);

  let weight = base;
  switch (template.rarity) {
    case 'common':
      weight = base;
      break;
    case 'uncommon':
      weight = base * (1 + (safeLuck - 1) * 0.4);
      break;
    case 'rare':
      weight = base * Math.pow(safeLuck, 0.8);
      break;
    case 'epic':
      weight = base * Math.pow(safeLuck, 1.1);
      break;
    case 'legendary':
      weight = base * Math.pow(safeLuck, 1.35);
      break;
  }

  if (template.perk) {
    weight *= 1 + (safeLuck - 1) * 0.35;
  }

  // Gently favor items closer to the player's active credit card scale once limits grow
  if (activeCardLimit >= 500) {
    const ratio = template.cost / activeCardLimit;
    if (ratio >= 0.02 && ratio <= 0.65) {
      weight *= 1.6;
    } else if (ratio < 0.002) {
      weight *= 0.35;
    }
  }

  return Math.max(0.01, weight);
}

function pickNextTrolleyTemplate(
  state: GameState,
  stats: GameStats,
  catalog: GameCatalog,
  rng: SeededRng,
): TrolleyItemTemplate | null {
  const allItems =
    catalog.items.length > 0 ? catalog.items : STARTER_FALLBACK_CATALOG.items;
  if (allItems.length === 0) {
    return null;
  }

  const activeCard =
    state.cards.find((c) => c.id === state.activeCardId && c.active) ??
    state.cards[0];
  const activeLimit = activeCard?.creditLimit ?? 100;
  const maxAffordable = Math.max(
    activeLimit,
    stats.totalCreditLimit * 0.85,
    100,
  );

  // Filter by Credit Score and optional minCreditLimit
  const eligibleByProgress = allItems.filter((item) => {
    if (item.minCreditScore > stats.creditScore + EPS) {
      return false;
    }
    if (
      item.minCreditLimit !== undefined &&
      stats.totalCreditLimit + EPS < item.minCreditLimit
    ) {
      return false;
    }
    return true;
  });

  const basePool = eligibleByProgress.length > 0 ? eligibleByProgress : allItems;

  // Keep items reasonably affordable relative to current limits
  const affordablePool = basePool.filter(
    (item) => item.cost <= maxAffordable * 1.15,
  );
  const candidates =
    affordablePool.length > 0
      ? affordablePool
      : [...basePool].sort((a, b) => a.cost - b.cost).slice(0, 3);

  let totalWeight = 0;
  const weights = candidates.map((item) => {
    const w = getItemSpawnWeight(item, stats.luck, activeLimit);
    totalWeight += w;
    return w;
  });

  if (totalWeight <= 0) {
    return rng.pick(candidates);
  }

  let roll = rng.next() * totalWeight;
  for (let i = 0; i < candidates.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) {
      return candidates[i];
    }
  }

  return candidates[candidates.length - 1];
}

export function createInitialState(
  seed = 1337,
  catalog: GameCatalog = STARTER_FALLBACK_CATALOG,
): GameState {
  const normalizedSeed = hashSeed(seed);
  const rng = new SeededRng(normalizedSeed);

  const starterTemplate =
    catalog.cards.find((c) => c.id === STARTER_CARD_TEMPLATE.id) ??
    catalog.cards[0] ??
    STARTER_CARD_TEMPLATE;
  const starterCard = instantiateCard(starterTemplate);

  const itemPool =
    catalog.items.length > 0 ? catalog.items : STARTER_FALLBACK_CATALOG.items;
  const starterItems = itemPool.filter(
    (item) =>
      item.minCreditScore <= DEFAULT_STARTING_CREDIT_SCORE &&
      item.cost <= starterCard.creditLimit &&
      (item.minCreditLimit === undefined ||
        item.minCreditLimit <= starterCard.creditLimit),
  );
  const pickPool = starterItems.length > 0 ? starterItems : itemPool;

  // Seed 3 initial starter items spaced evenly across the 448px track
  const initialPositions = [64, 208, 352];
  const trolley: TrolleyItemInstance[] = [];
  let nextInstanceSeq = 1;

  for (const x of initialPositions) {
    if (pickPool.length === 0) break;
    const template = rng.pick(pickPool);
    trolley.push(
      instantiateTrolleyItem(
        template,
        `item-${nextInstanceSeq}`,
        x,
        DEFAULT_TROLLEY_SPEED,
      ),
    );
    nextInstanceSeq += 1;
  }

  return {
    version: SAVE_SCHEMA_VERSION,
    seed: normalizedSeed,
    rngState: rng.getState(),
    status: 'running',
    cash: DEFAULT_STARTING_CASH,
    creditScore: DEFAULT_STARTING_CREDIT_SCORE,
    baseSellPower: DEFAULT_STARTING_SELL_POWER,
    elapsedSeconds: 0,
    billingCycleNumber: 1,
    billingCycleElapsed: 0,
    lastStatementSummary: null,
    peakDebt: 0,
    activeCardId: starterCard.id,
    cards: [starterCard],
    trolley,
    trolleySpawnCooldown: 2.2,
    inventory: [],
    maxInventory: DEFAULT_MAX_INVENTORY,
    autoFlipCooldown: 0,
    perks: [],
    upgradeLevels: {},
    totalItemsFlipped: 0,
    totalPaidOff: 0,
    nextInstanceSeq,
    log: [
      {
        id: 'log-init',
        timestampSeconds: 0,
        message: `Opened ${starterCard.name} (${formatCurrency(starterCard.creditLimit)} limit).`,
        tone: 'neutral',
      },
    ],
  };
}

export function computeStats(state: GameState): GameStats {
  let totalDebt = 0;
  let totalCreditLimit = 0;

  for (const card of state.cards) {
    totalDebt += Math.max(0, finiteOrZero(card.balance));
    if (card.active) {
      totalCreditLimit += Math.max(0, finiteOrZero(card.creditLimit));
    }
  }

  const utilization =
    totalCreditLimit > 0 ? finiteOrZero(totalDebt / totalCreditLimit) : 0;
  const creditScore = clampCreditScore(state.creditScore);
  const creditTier = getCreditTier(creditScore);

  const sellPower = Math.max(
    0.1,
    finiteOrZero(state.baseSellPower) + sumPerkKind(state.perks, 'sell_power'),
  );
  const perkFlipMultiplier = Math.max(
    0.1,
    1 + sumPerkKind(state.perks, 'flip_multiplier'),
  );
  const effectiveFlipMultiplier = finiteOrZero(sellPower * perkFlipMultiplier);
  const luck = Math.max(0.1, 1 + sumPerkKind(state.perks, 'luck'));
  const csMultiplier = Math.max(
    0.1,
    1 + sumPerkKind(state.perks, 'cs_multiplier'),
  );
  const autoFlipRate = Math.max(0, sumPerkKind(state.perks, 'auto_flipper'));

  const { zone, baseDelta } = getUtilizationBracket(utilization, totalDebt);
  const balanceScale = computeBalanceScale(totalDebt);
  const rawProjected =
    baseDelta > 0
      ? baseDelta * balanceScale * csMultiplier
      : baseDelta * balanceScale;
  const roundedProjected = Math.round(rawProjected);
  const projectedBaseDelta = roundedProjected === 0 ? 0 : roundedProjected;

  const billingCycleNumber = Math.max(
    1,
    Math.floor(finiteOrZero(state.billingCycleNumber) || 1),
  );
  const billingCycleElapsed = Math.max(
    0,
    finiteOrZero(state.billingCycleElapsed),
  );
  const billingCycleDuration = BILLING_CYCLE_SECONDS;
  const billingCycleRemaining = Math.max(
    0,
    billingCycleDuration - billingCycleElapsed,
  );
  const billingCycleProgress = Math.max(
    0,
    Math.min(1, billingCycleElapsed / billingCycleDuration),
  );

  const peakDebt = Math.max(finiteOrZero(state.peakDebt), totalDebt);
  const winProgress = Math.max(
    0,
    Math.min(1, finiteOrZero(totalDebt / WIN_DEBT_TARGET)),
  );

  return {
    totalDebt,
    totalCreditLimit,
    utilization,
    utilizationZone: zone,
    creditScore,
    creditTier,
    csRatePerSecond: 0,
    billingCycleNumber,
    billingCycleElapsed,
    billingCycleDuration,
    billingCycleRemaining,
    billingCycleProgress,
    balanceScale,
    projectedBaseDelta,
    cash: Math.max(0, finiteOrZero(state.cash)),
    sellPower,
    perkFlipMultiplier,
    effectiveFlipMultiplier,
    luck,
    csMultiplier,
    autoFlipRate,
    elapsedSeconds: Math.max(0, finiteOrZero(state.elapsedSeconds)),
    peakDebt,
    winProgress,
  };
}

export function getItemFlipCash(
  item: { baseValue: number },
  state: GameState,
): number {
  const baseValue = Math.max(0, finiteOrZero(item.baseValue));
  if (baseValue <= 0) {
    return 0;
  }
  const stats = computeStats(state);
  return roundCents(baseValue * stats.sellPower * stats.perkFlipMultiplier);
}

export function buyTrolleyItem(state: GameState, instanceId: string): GameState {
  if (state.status !== 'running') {
    return state;
  }

  const item = state.trolley.find((entry) => entry.instanceId === instanceId);
  if (!item) {
    return state;
  }

  const activeCard = state.cards.find(
    (card) => card.id === state.activeCardId && card.active,
  );
  if (!activeCard) {
    return state;
  }

  if (activeCard.balance + item.cost > activeCard.creditLimit + EPS) {
    return state;
  }

  if (item.baseValue > 0 && state.inventory.length >= state.maxInventory) {
    return state;
  }

  const cashback =
    activeCard.cashbackRate > 0
      ? roundCents(item.cost * activeCard.cashbackRate)
      : 0;

  const nextCards = state.cards.map((card) =>
    card.id === activeCard.id
      ? { ...card, balance: roundCents(card.balance + item.cost) }
      : card,
  );

  const nextTrolley = state.trolley.filter(
    (entry) => entry.instanceId !== instanceId,
  );

  const nextInventory: InventoryItem[] =
    item.baseValue > 0
      ? [
          ...state.inventory,
          {
            instanceId: item.instanceId,
            templateId: item.templateId,
            name: item.name,
            shortLabel: item.shortLabel,
            rarity: item.rarity,
            costPaid: item.cost,
            baseValue: item.baseValue,
            iconId: item.iconId,
            acquiredAtSeconds: state.elapsedSeconds,
          },
        ]
      : state.inventory;

  let nextState: GameState = {
    ...state,
    cash: roundCents(state.cash + cashback),
    cards: nextCards,
    trolley: nextTrolley,
    inventory: nextInventory,
    log: appendLog(
      state.log,
      state.elapsedSeconds,
      `Swiped ${item.name} for ${formatCurrency(item.cost)}${item.perk ? ` (${item.perk.label})` : ''}.`,
      item.perk ? 'positive' : 'neutral',
      state.nextInstanceSeq,
    ),
  };

  if (item.perk) {
    nextState = applyPerkEffect(
      nextState,
      `item-perk-${item.templateId}`,
      item.name,
      item.perk,
    );
  }

  const stats = computeStats(nextState);
  const won = isWinConditionMet(stats.totalDebt, stats.creditScore);

  return {
    ...nextState,
    peakDebt: stats.peakDebt,
    status: won ? 'won' : nextState.status,
    log: won
      ? appendLog(
          nextState.log,
          nextState.elapsedSeconds,
          'SHAMSHACK TRILLIONAIRE! $1T debt reached with Good+ Credit Score!',
          'positive',
          nextState.nextInstanceSeq + 1,
        )
      : nextState.log,
  };
}

export function sellFlipItem(state: GameState, instanceId: string): GameState {
  if (state.status !== 'running') {
    return state;
  }

  const item = state.inventory.find((entry) => entry.instanceId === instanceId);
  if (!item) {
    return state;
  }

  const payout = getItemFlipCash(item, state);
  const nextInventory = state.inventory.filter(
    (entry) => entry.instanceId !== instanceId,
  );

  return {
    ...state,
    cash: roundCents(state.cash + payout),
    inventory: nextInventory,
    totalItemsFlipped: state.totalItemsFlipped + 1,
    log: appendLog(
      state.log,
      state.elapsedSeconds,
      `Flipped ${item.name} for ${formatCurrency(payout)}.`,
      'positive',
      state.totalItemsFlipped + 1,
    ),
  };
}

export function sellAllFlipItems(state: GameState): GameState {
  if (state.status !== 'running' || state.inventory.length === 0) {
    return state;
  }

  let totalPayout = 0;
  for (const item of state.inventory) {
    totalPayout += getItemFlipCash(item, state);
  }
  totalPayout = roundCents(totalPayout);
  const flippedCount = state.inventory.length;

  return {
    ...state,
    cash: roundCents(state.cash + totalPayout),
    inventory: [],
    totalItemsFlipped: state.totalItemsFlipped + flippedCount,
    log: appendLog(
      state.log,
      state.elapsedSeconds,
      `Flipped ${flippedCount} item${flippedCount === 1 ? '' : 's'} for ${formatCurrency(totalPayout)}.`,
      'positive',
      state.totalItemsFlipped + flippedCount,
    ),
  };
}

export function computeCardPaymentAmount(
  state: GameState,
  cardId: string,
  mode: PayCardMode,
  customAmount?: number,
): number {
  const card = state.cards.find((entry) => entry.id === cardId);
  if (!card || card.balance <= 0 || state.cash <= 0) {
    return 0;
  }

  const maxPayable = Math.min(state.cash, card.balance);
  if (maxPayable <= 0) {
    return 0;
  }

  if (mode === 'min') {
    const minDue = Math.max(5, Math.ceil(card.balance * card.minPaymentRate));
    return roundCents(Math.min(minDue, maxPayable));
  }

  if (mode === 'sweetspot') {
    const stats = computeStats(state);
    const targetDebt = stats.totalCreditLimit * SWEETSPOT_TARGET_UTILIZATION;
    if (stats.totalDebt <= targetDebt + EPS) {
      return 0;
    }
    const needed = stats.totalDebt - targetDebt;
    return roundCents(Math.min(needed, maxPayable));
  }

  // 'custom'
  const requested =
    customAmount !== undefined && Number.isFinite(customAmount)
      ? Math.max(0, customAmount)
      : 0;
  return roundCents(Math.min(requested, maxPayable));
}

export function payCard(
  state: GameState,
  cardId: string,
  mode: PayCardMode,
  customAmount?: number,
): GameState {
  if (state.status !== 'running') {
    return state;
  }

  const card = state.cards.find((entry) => entry.id === cardId);
  if (!card) {
    return state;
  }

  const payment = computeCardPaymentAmount(state, cardId, mode, customAmount);
  if (payment <= 0) {
    return state;
  }

  const minDue = Math.min(
    card.balance,
    Math.max(5, Math.ceil(card.balance * card.minPaymentRate)),
  );
  const clearsDelinquency = payment + EPS >= minDue || payment >= card.balance - EPS;

  const nextCards = state.cards.map((entry) =>
    entry.id === cardId
      ? {
          ...entry,
          balance: Math.max(0, roundCents(entry.balance - payment)),
          delinquentCycles: clearsDelinquency ? 0 : entry.delinquentCycles,
        }
      : entry,
  );

  return {
    ...state,
    cash: Math.max(0, roundCents(state.cash - payment)),
    cards: nextCards,
    totalPaidOff: roundCents(state.totalPaidOff + payment),
    log: appendLog(
      state.log,
      state.elapsedSeconds,
      `Paid ${formatCurrency(payment)} on ${card.shortName} (${mode}).`,
      'neutral',
      Math.round(state.totalPaidOff + payment),
    ),
  };
}

export function unlockCard(
  state: GameState,
  templateId: string,
  catalog: GameCatalog = STARTER_FALLBACK_CATALOG,
): GameState {
  if (state.status !== 'running') {
    return state;
  }

  const template = catalog.cards.find((c) => c.id === templateId);
  if (!template) {
    return state;
  }

  if (state.cards.some((c) => c.templateId === templateId)) {
    return state;
  }

  if (state.creditScore + EPS < template.requiredCreditScore) {
    return state;
  }

  const newCard = instantiateCard(template);

  return {
    ...state,
    activeCardId: state.activeCardId || newCard.id,
    cards: [...state.cards, newCard],
    log: appendLog(
      state.log,
      state.elapsedSeconds,
      `Unlocked ${newCard.name} (${formatCurrency(newCard.creditLimit)} limit)!`,
      'positive',
      state.cards.length + 1,
    ),
  };
}

export function setActiveCard(state: GameState, cardId: string): GameState {
  const card = state.cards.find((c) => c.id === cardId && c.active);
  if (!card || state.activeCardId === cardId) {
    return state;
  }
  return {
    ...state,
    activeCardId: cardId,
  };
}

export function getUpgradeCost(
  upgrade: UpgradeTemplate,
  currentLevel: number,
): number {
  const level = Math.max(0, Math.floor(currentLevel));
  return roundCents(upgrade.baseCost * Math.pow(upgrade.costScaling, level));
}

export function buyUpgrade(
  state: GameState,
  upgradeId: string,
  catalog: GameCatalog = STARTER_FALLBACK_CATALOG,
): GameState {
  if (state.status !== 'running') {
    return state;
  }

  const upgrade = catalog.upgrades.find((u) => u.id === upgradeId);
  if (!upgrade) {
    return state;
  }

  const currentLevel = state.upgradeLevels[upgradeId] ?? 0;
  if (currentLevel >= upgrade.maxLevel) {
    return state;
  }

  if (
    upgrade.requiredCreditScore !== undefined &&
    state.creditScore + EPS < upgrade.requiredCreditScore
  ) {
    return state;
  }

  const cost = getUpgradeCost(upgrade, currentLevel);
  if (state.cash + EPS < cost) {
    return state;
  }

  const baseNext: GameState = {
    ...state,
    cash: Math.max(0, roundCents(state.cash - cost)),
    upgradeLevels: {
      ...state.upgradeLevels,
      [upgradeId]: currentLevel + 1,
    },
    log: appendLog(
      state.log,
      state.elapsedSeconds,
      `Bought ${upgrade.name} Lv.${currentLevel + 1} (${upgrade.effect.label}).`,
      'positive',
      currentLevel + 1,
    ),
  };

  return applyPerkEffect(
    baseNext,
    `upgrade-${upgrade.id}`,
    upgrade.name,
    upgrade.effect,
  );
}

export function tickGame(
  state: GameState,
  dt: number,
  catalog: GameCatalog = STARTER_FALLBACK_CATALOG,
): GameState {
  if (state.status !== 'running') {
    return state;
  }

  if (!Number.isFinite(dt) || dt <= 0) {
    return state;
  }

  const clampedDt = Math.min(MAX_TICK_DT, dt);
  const rng = SeededRng.fromState(state.rngState);
  const nextElapsed = state.elapsedSeconds + clampedDt;

  let cash = state.cash;
  let creditScore = clampCreditScore(state.creditScore);
  let totalPaidOff = state.totalPaidOff;
  let totalItemsFlipped = state.totalItemsFlipped;
  let nextInstanceSeq = state.nextInstanceSeq;
  let log = state.log;

  // Compute current stats for csMultiplier, luck, autoFlipRate
  const initialStats = computeStats(state);

  // 1. Scroll trolley items left & despawn off-track items
  const nextTrolley: TrolleyItemInstance[] = [];
  for (const item of state.trolley) {
    const nextX = item.x - item.speed * clampedDt;
    if (nextX >= -TROLLEY_ITEM_WIDTH) {
      nextTrolley.push({ ...item, x: nextX });
    }
  }

  // 2. Spawn new trolley item on cooldown
  let trolleySpawnCooldown = state.trolleySpawnCooldown - clampedDt;
  if (trolleySpawnCooldown <= 0) {
    const rightmostX = nextTrolley.reduce(
      (maxX, item) => Math.max(maxX, item.x),
      -Infinity,
    );
    const hasSpaceAtRightEdge =
      nextTrolley.length < MAX_TROLLEY_ITEMS &&
      rightmostX <= TROLLEY_TRACK_WIDTH - TROLLEY_ITEM_WIDTH - TROLLEY_MIN_GAP;

    if (hasSpaceAtRightEdge) {
      const template = pickNextTrolleyTemplate(state, initialStats, catalog, rng);
      if (template) {
        nextTrolley.push(
          instantiateTrolleyItem(
            template,
            `item-${nextInstanceSeq}`,
            TROLLEY_TRACK_WIDTH,
            DEFAULT_TROLLEY_SPEED,
          ),
        );
        nextInstanceSeq += 1;
      }
      trolleySpawnCooldown = rng.range(2.2, 3.2);
    } else {
      trolleySpawnCooldown = 0.4;
    }
  }

  // 3. Accrue APR interest & tick billing cycles on cards
  const nextCards: CreditCard[] = state.cards.map((card) => {
    let balance = Math.max(0, finiteOrZero(card.balance));
    let cycleElapsedSeconds = card.cycleElapsedSeconds + clampedDt;
    let delinquentCycles = card.delinquentCycles;

    if (balance > 0 && card.apr > 0) {
      const interest =
        balance * (card.apr / GAME_SECONDS_PER_APR_YEAR) * clampedDt;
      balance = balance + interest;
    }

    if (card.billingCycleSeconds > 0) {
      while (cycleElapsedSeconds >= card.billingCycleSeconds) {
        cycleElapsedSeconds -= card.billingCycleSeconds;

        if (balance > 0) {
          const minDue = Math.min(
            balance,
            Math.max(5, Math.ceil(balance * card.minPaymentRate)),
          );
          if (cash + EPS >= minDue) {
            cash = Math.max(0, roundCents(cash - minDue));
            balance = Math.max(0, roundCents(balance - minDue));
            totalPaidOff = roundCents(totalPaidOff + minDue);
            delinquentCycles = 0;
            log = appendLog(
              log,
              nextElapsed,
              `Auto-paid ${formatCurrency(minDue)} min on ${card.shortName}.`,
              'positive',
              nextInstanceSeq,
            );
          } else {
            delinquentCycles += 1;
            log = appendLog(
              log,
              nextElapsed,
              `Missed minimum payment on ${card.shortName}!`,
              'danger',
              nextInstanceSeq,
            );
          }
        }
      }
    }

    return {
      ...card,
      balance,
      cycleElapsedSeconds,
      delinquentCycles,
    };
  });

  // 4. Advance global Billing Cycle timer & close statement on 30s cadence
  let totalDebt = 0;
  for (const card of nextCards) {
    totalDebt += Math.max(0, finiteOrZero(card.balance));
  }

  let billingCycleNumber = state.billingCycleNumber;
  let billingCycleElapsed = state.billingCycleElapsed + clampedDt;
  let lastStatementSummary = state.lastStatementSummary;

  while (billingCycleElapsed >= BILLING_CYCLE_SECONDS - EPS) {
    billingCycleElapsed = Math.max(
      0,
      billingCycleElapsed - BILLING_CYCLE_SECONDS,
    );

    const statementSnapshot: GameState = {
      ...state,
      cash,
      creditScore,
      elapsedSeconds: nextElapsed,
      billingCycleNumber,
      billingCycleElapsed,
      cards: nextCards,
    };
    const summary = evaluateStatementClose(
      statementSnapshot,
      rng,
      nextElapsed,
    );
    creditScore = summary.newScore;
    lastStatementSummary = summary;
    billingCycleNumber += 1;

    const deltaSign = summary.finalDelta > 0 ? '+' : '';
    const luckTag = summary.luckTriggered
      ? ` [LUCKY ${summary.luckMultiplier.toFixed(2)}x]`
      : '';
    const tone: ActivityLogEntry['tone'] =
      summary.finalDelta > 0
        ? 'positive'
        : summary.finalDelta < 0
          ? summary.utilizationZone === 'danger'
            ? 'danger'
            : 'warning'
          : 'neutral';
    log = appendLog(
      log,
      nextElapsed,
      `Stmt #${summary.cycleNumber}: ${summary.reason} (${deltaSign}${summary.finalDelta} CS -> ${formatCreditScore(summary.newScore)})${luckTag}.`,
      tone,
      nextInstanceSeq + summary.cycleNumber,
    );
  }

  // 5. Run Auto-Flipper if unlocked
  let nextInventory = state.inventory;
  let autoFlipCooldown = state.autoFlipCooldown;

  if (initialStats.autoFlipRate > 0) {
    if (nextInventory.length > 0) {
      autoFlipCooldown -= clampedDt;
      const interval = 1 / initialStats.autoFlipRate;
      let flippedHere = 0;
      let flipCash = 0;

      while (autoFlipCooldown <= 0 && flippedHere < nextInventory.length) {
        const item = nextInventory[flippedHere];
        flipCash += roundCents(
          Math.max(0, item.baseValue) *
            initialStats.sellPower *
            initialStats.perkFlipMultiplier,
        );
        flippedHere += 1;
        autoFlipCooldown += interval;
      }

      if (flippedHere > 0) {
        nextInventory = nextInventory.slice(flippedHere);
        cash = roundCents(cash + flipCash);
        totalItemsFlipped += flippedHere;
      }
    } else {
      autoFlipCooldown = Math.max(0, autoFlipCooldown - clampedDt);
    }
  }

  // 6. Peak debt & Win condition check
  const peakDebt = Math.max(state.peakDebt, totalDebt);
  const won = isWinConditionMet(totalDebt, creditScore);
  if (won) {
    log = appendLog(
      log,
      nextElapsed,
      'SHAMSHACK TRILLIONAIRE! $1T debt reached with Good+ Credit Score!',
      'positive',
      nextInstanceSeq + 1,
    );
  }

  return {
    ...state,
    rngState: rng.getState(),
    status: won ? 'won' : state.status,
    cash,
    creditScore,
    elapsedSeconds: nextElapsed,
    billingCycleNumber,
    billingCycleElapsed,
    lastStatementSummary,
    peakDebt,
    cards: nextCards,
    trolley: nextTrolley,
    trolleySpawnCooldown,
    inventory: nextInventory,
    autoFlipCooldown,
    totalItemsFlipped,
    totalPaidOff,
    nextInstanceSeq,
    log,
  };
}
