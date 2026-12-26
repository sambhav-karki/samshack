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
  type RunStatus,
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

const MISSED_PAYMENT_CS_PENALTY = 25;

export const STARTER_CARD_TEMPLATE: CardTemplate = {
  id: 'shamshack-credit-builder',
  name: 'ShamShack Credit Builder',
  shortName: 'SHAM BUILDER',
  issuer: 'ShamShack Financial',
  tier: 'Starter',
  creditLimit: 100,
  apr: 0.2499,
  baseMinPayment: 5,
  minPaymentRate: 0.03,
  cycleFee: 2,
  lateFee: 15,
  billingCycleSeconds: BILLING_CYCLE_SECONDS,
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
      cost: 4,
      resaleRatio: 0.5,
      baseValue: 2,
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
      cost: 6,
      resaleRatio: 0.5,
      baseValue: 3,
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
      cost: 10,
      resaleRatio: 0.4,
      baseValue: 4,
      minCreditScore: 200,
      iconId: 'tshirt',
      flavor: 'Faded graphic tee with modest thrift resale.',
    },
    {
      id: 'used-phone-charger',
      name: 'Used Phone Charger',
      shortLabel: 'CHARGER',
      tier: 1,
      rarity: 'common',
      cost: 12,
      resaleRatio: 0.42,
      baseValue: 5,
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
      cost: 20,
      resaleRatio: 0.35,
      baseValue: 7,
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
      resaleRatio: 0.54,
      baseValue: 15,
      minCreditScore: 200,
      iconId: 'sneakers',
      flavor: 'Factory seconds that need Sell Power to clear a profit.',
    },
    {
      id: 'misprinted-vinyl-lp',
      name: 'Misprinted Vinyl LP',
      shortLabel: 'VINYL LP',
      tier: 1,
      rarity: 'rare',
      cost: 20,
      resaleRatio: 1.15,
      baseValue: 23,
      minCreditScore: 200,
      iconId: 'vinyl',
      flavor: 'Rare collector pressing that flips above sticker even at 1.0x.',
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
    baseMinPayment: template.baseMinPayment,
    minPaymentRate: template.minPaymentRate,
    cycleFee: template.cycleFee,
    lateFee: template.lateFee,
    autopayMin: true,
    paidThisCycle: 0,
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
  inflationMultiplier = 1,
): TrolleyItemInstance {
  const safeMult =
    Number.isFinite(inflationMultiplier) && inflationMultiplier > 0
      ? inflationMultiplier
      : 1;
  const cost = Math.max(1, Math.round(template.cost * safeMult));
  const resaleRatio = Math.max(0, finiteOrZero(template.resaleRatio));
  const baseValue = Math.round(cost * resaleRatio);

  return {
    instanceId,
    templateId: template.id,
    name: template.name,
    shortLabel: template.shortLabel,
    rarity: template.rarity,
    cost,
    resaleRatio,
    baseValue,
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

export function computeInflationMultiplier(cycleNumber: number): number {
  const safeCycle = Number.isFinite(cycleNumber) ? cycleNumber : 1;
  return Number(
    Math.pow(1.2, Math.floor(Math.max(0, safeCycle - 1) / 5)).toFixed(4),
  );
}

export function getCardMinimumPayment(card: CreditCard): number {
  const balance = Math.max(0, finiteOrZero(card.balance));
  if (balance <= EPS) {
    return 0;
  }
  const baseMin = Math.max(0, finiteOrZero(card.baseMinPayment));
  const rate = Math.max(0, finiteOrZero(card.minPaymentRate));
  const required = Math.max(baseMin, Math.ceil(balance * rate));
  return roundCents(Math.min(balance, required));
}

export function toggleCardAutopay(state: GameState, cardId: string): GameState {
  if (state.status !== 'running') {
    return state;
  }
  const card = state.cards.find((c) => c.id === cardId);
  if (!card) {
    return state;
  }
  return {
    ...state,
    cards: state.cards.map((entry) =>
      entry.id === cardId
        ? { ...entry, autopayMin: !entry.autopayMin }
        : entry,
    ),
  };
}

export function checkBankruptcy(
  state: GameState,
  justDefaulted = false,
): { bankrupt: boolean; reason: string | null } {
  let totalAvailableCredit = 0;
  for (const card of state.cards) {
    if (card.active) {
      totalAvailableCredit += Math.max(
        0,
        finiteOrZero(card.creditLimit) - Math.max(0, finiteOrZero(card.balance)),
      );
    }
  }

  const cash = Math.max(0, finiteOrZero(state.cash));
  const sellableInventory = state.inventory.filter(
    (item) => finiteOrZero(item.resaleRatio) > 0,
  ).length;

  if (justDefaulted && cash <= EPS && totalAvailableCredit <= EPS) {
    return {
      bankrupt: true,
      reason: 'Defaulted with $0 cash and all cards maxed out.',
    };
  }

  if (sellableInventory === 0 && state.trolley.length > 0) {
    let cheapestCost = Infinity;
    for (const item of state.trolley) {
      const itemCost = Math.max(0, finiteOrZero(item.cost));
      if (itemCost < cheapestCost) {
        cheapestCost = itemCost;
      }
    }
    if (
      Number.isFinite(cheapestCost) &&
      totalAvailableCredit + cash + EPS < cheapestCost
    ) {
      return {
        bankrupt: true,
        reason: 'No flip items left and cannot afford any trolley item.',
      };
    }
  }

  return { bankrupt: false, reason: null };
}

export interface CycleSettlementInfo {
  cycleFeesCharged: number;
  autopayPaid: number;
  missedPayments: number;
  lateFeesCharged: number;
  missedPaymentPenalty: number;
  inflationMultiplier: number;
}

export function evaluateStatementClose(
  state: GameState,
  rng: SeededRng,
  closedAtSeconds = state.elapsedSeconds,
  settlement?: Partial<CycleSettlementInfo>,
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

  const cycleNumber = Math.max(
    1,
    Math.floor(finiteOrZero(state.billingCycleNumber) || 1),
  );
  const cycleFeesCharged = Math.max(
    0,
    finiteOrZero(settlement?.cycleFeesCharged ?? 0),
  );
  const autopayPaid = Math.max(0, finiteOrZero(settlement?.autopayPaid ?? 0));
  const missedPayments = Math.max(
    0,
    Math.floor(finiteOrZero(settlement?.missedPayments ?? 0)),
  );
  const lateFeesCharged = Math.max(
    0,
    finiteOrZero(settlement?.lateFeesCharged ?? 0),
  );
  const missedPaymentPenalty = Math.max(
    0,
    finiteOrZero(
      settlement?.missedPaymentPenalty ??
        missedPayments * MISSED_PAYMENT_CS_PENALTY,
    ),
  );
  const inflationMultiplier =
    settlement?.inflationMultiplier !== undefined &&
    Number.isFinite(settlement.inflationMultiplier)
      ? settlement.inflationMultiplier
      : computeInflationMultiplier(cycleNumber);

  const rawDelta =
    baseDelta > 0
      ? baseDelta * balanceScale * stats.csMultiplier * luckMultiplier
      : baseDelta * balanceScale * luckMultiplier;
  const roundedDelta = Math.round(rawDelta) - missedPaymentPenalty;
  const previousScore = clampCreditScore(state.creditScore);
  const newScore = clampCreditScore(previousScore + roundedDelta);
  const delta = newScore - previousScore;
  const finalDelta = delta === 0 ? 0 : delta;

  return {
    cycleNumber,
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
    cycleFeesCharged,
    autopayPaid,
    missedPayments,
    lateFeesCharged,
    missedPaymentPenalty,
    inflationMultiplier,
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

  // Keep items reasonably affordable relative to current limits (accounting for inflation)
  const inflationMult = stats.inflationMultiplier;
  const affordablePool = basePool.filter(
    (item) =>
      Math.max(1, Math.round(item.cost * inflationMult)) <=
      maxAffordable * 1.15,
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
    bankruptReason: null,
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
  let totalAvailableCredit = 0;
  let totalCycleFees = 0;

  for (const card of state.cards) {
    const balance = Math.max(0, finiteOrZero(card.balance));
    totalDebt += balance;
    if (card.active) {
      const limit = Math.max(0, finiteOrZero(card.creditLimit));
      totalCreditLimit += limit;
      totalAvailableCredit += Math.max(0, limit - balance);
      totalCycleFees += Math.max(0, finiteOrZero(card.cycleFee));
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
  const cashbackBonus = Math.max(
    0,
    sumPerkKind(state.perks, 'cashback_bonus'),
  );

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
  const inflationMultiplier = computeInflationMultiplier(billingCycleNumber);

  const peakDebt = Math.max(finiteOrZero(state.peakDebt), totalDebt);
  const winProgress = Math.max(
    0,
    Math.min(1, finiteOrZero(totalDebt / WIN_DEBT_TARGET)),
  );

  return {
    totalDebt,
    totalCreditLimit,
    totalAvailableCredit,
    totalCycleFees: roundCents(totalCycleFees),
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
    inflationMultiplier,
    balanceScale,
    projectedBaseDelta,
    cash: Math.max(0, finiteOrZero(state.cash)),
    cashbackBonus,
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
  item: {
    cost?: number;
    costPaid?: number;
    resaleRatio: number;
    baseValue?: number;
  },
  state: GameState,
): number {
  const buyPrice = Math.max(0, finiteOrZero(item.costPaid ?? item.cost ?? 0));
  const resaleRatio = Math.max(0, finiteOrZero(item.resaleRatio));
  if (resaleRatio <= 0 || buyPrice <= 0) {
    return 0;
  }
  const stats = computeStats(state);
  return Math.round(
    buyPrice * resaleRatio * stats.sellPower * stats.perkFlipMultiplier,
  );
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

  const isFlippable = finiteOrZero(item.resaleRatio) > 0;
  if (isFlippable && state.inventory.length >= state.maxInventory) {
    return state;
  }

  const preBuyStats = computeStats(state);
  const effectiveCashbackRate = Math.max(
    0,
    finiteOrZero(activeCard.cashbackRate) + preBuyStats.cashbackBonus,
  );
  const cashback =
    effectiveCashbackRate > 0
      ? roundCents(item.cost * effectiveCashbackRate)
      : 0;

  const nextCards = state.cards.map((card) =>
    card.id === activeCard.id
      ? { ...card, balance: roundCents(card.balance + item.cost) }
      : card,
  );

  const nextTrolley = state.trolley.filter(
    (entry) => entry.instanceId !== instanceId,
  );

  const nextInventory: InventoryItem[] = isFlippable
    ? [
        ...state.inventory,
        {
          instanceId: item.instanceId,
          templateId: item.templateId,
          name: item.name,
          shortLabel: item.shortLabel,
          rarity: item.rarity,
          costPaid: item.cost,
          resaleRatio: item.resaleRatio,
          baseValue: Math.round(item.cost * item.resaleRatio),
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
  if (won) {
    return {
      ...nextState,
      peakDebt: stats.peakDebt,
      status: 'won',
      log: appendLog(
        nextState.log,
        nextState.elapsedSeconds,
        'SHAMSHACK TRILLIONAIRE! $1T debt reached with Good+ Credit Score!',
        'positive',
        nextState.nextInstanceSeq + 1,
      ),
    };
  }

  const bankruptcy = checkBankruptcy(nextState, false);
  if (bankruptcy.bankrupt) {
    return {
      ...nextState,
      peakDebt: stats.peakDebt,
      status: 'lost',
      bankruptReason: bankruptcy.reason,
      log: appendLog(
        nextState.log,
        nextState.elapsedSeconds,
        `BANKRUPT! ${bankruptcy.reason ?? 'Out of credit and cash.'}`,
        'danger',
        nextState.nextInstanceSeq + 1,
      ),
    };
  }

  return {
    ...nextState,
    peakDebt: stats.peakDebt,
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
    return roundCents(Math.min(state.cash, getCardMinimumPayment(card)));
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

  const minDue = getCardMinimumPayment(card);
  const nextPaidThisCycle = roundCents(card.paidThisCycle + payment);
  const clearsDelinquency =
    nextPaidThisCycle + EPS >= minDue || payment >= card.balance - EPS;

  const nextCards = state.cards.map((entry) =>
    entry.id === cardId
      ? {
          ...entry,
          balance: Math.max(0, roundCents(entry.balance - payment)),
          paidThisCycle: nextPaidThisCycle,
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
  let status: RunStatus = state.status;
  let bankruptReason = state.bankruptReason;

  // Compute current stats for csMultiplier, luck, autoFlipRate, inflationMultiplier
  const initialStats = computeStats(state);

  // 1. Scroll trolley items left & despawn off-track items
  const nextTrolley: TrolleyItemInstance[] = [];
  for (const item of state.trolley) {
    const nextX = item.x - item.speed * clampedDt;
    if (nextX >= -TROLLEY_ITEM_WIDTH) {
      nextTrolley.push({ ...item, x: nextX });
    }
  }

  // 2. Spawn new trolley item on cooldown (scaled by 5-cycle inflation)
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
            initialStats.inflationMultiplier,
          ),
        );
        nextInstanceSeq += 1;
      }
      trolleySpawnCooldown = rng.range(2.2, 3.2);
    } else {
      trolleySpawnCooldown = 0.4;
    }
  }

  // 3. Accrue APR interest on cards
  let nextCards: CreditCard[] = state.cards.map((card) => {
    let balance = Math.max(0, finiteOrZero(card.balance));
    if (balance > 0 && card.apr > 0) {
      const interest =
        balance * (card.apr / GAME_SECONDS_PER_APR_YEAR) * clampedDt;
      balance = balance + interest;
    }

    return {
      ...card,
      balance,
    };
  });

  // 4. Advance global Billing Cycle timer & close statement on 30s cadence
  let billingCycleNumber = state.billingCycleNumber;
  let billingCycleElapsed = state.billingCycleElapsed + clampedDt;
  let lastStatementSummary = state.lastStatementSummary;

  while (
    billingCycleElapsed >= BILLING_CYCLE_SECONDS - EPS &&
    status === 'running'
  ) {
    billingCycleElapsed = Math.max(
      0,
      billingCycleElapsed - BILLING_CYCLE_SECONDS,
    );

    const cycleInflation = computeInflationMultiplier(billingCycleNumber);
    let cycleFeesCharged = 0;
    let autopayPaid = 0;
    let missedPayments = 0;
    let lateFeesCharged = 0;
    let missedPaymentPenalty = 0;

    // 4a. Apply Billing Cycle Fees, Per-Card Autopay & Missed Payment Penalties
    nextCards = nextCards.map((card) => {
      if (!card.active) {
        return {
          ...card,
          paidThisCycle: 0,
          cycleElapsedSeconds: billingCycleElapsed,
        };
      }

      const balanceBeforeFee = Math.max(0, finiteOrZero(card.balance));
      const fee = Math.max(0, finiteOrZero(card.cycleFee));
      let balance =
        fee > 0 ? roundCents(balanceBeforeFee + fee) : balanceBeforeFee;
      if (fee > 0) {
        cycleFeesCharged = roundCents(cycleFeesCharged + fee);
      }

      let delinquentCycles = card.delinquentCycles;

      if (balance > EPS) {
        const requiredMin = getCardMinimumPayment({ ...card, balance });

        if (card.autopayMin) {
          if (cash + EPS >= requiredMin) {
            cash = Math.max(0, roundCents(cash - requiredMin));
            balance = Math.max(0, roundCents(balance - requiredMin));
            autopayPaid = roundCents(autopayPaid + requiredMin);
            totalPaidOff = roundCents(totalPaidOff + requiredMin);
            delinquentCycles = 0;
          } else {
            const lateFee = Math.max(0, finiteOrZero(card.lateFee));
            balance = roundCents(balance + lateFee);
            lateFeesCharged = roundCents(lateFeesCharged + lateFee);
            delinquentCycles += 1;
            missedPayments += 1;
            missedPaymentPenalty += MISSED_PAYMENT_CS_PENALTY;
            log = appendLog(
              log,
              nextElapsed,
              `Missed autopay on ${card.shortName}! +${formatCurrency(lateFee)} late fee.`,
              'danger',
              nextInstanceSeq + billingCycleNumber,
            );
          }
        } else if (
          balanceBeforeFee > EPS &&
          card.paidThisCycle + EPS < requiredMin
        ) {
          const lateFee = Math.max(0, finiteOrZero(card.lateFee));
          balance = roundCents(balance + lateFee);
          lateFeesCharged = roundCents(lateFeesCharged + lateFee);
          delinquentCycles += 1;
          missedPayments += 1;
          missedPaymentPenalty += MISSED_PAYMENT_CS_PENALTY;
          log = appendLog(
            log,
            nextElapsed,
            `Missed minimum payment on ${card.shortName}! +${formatCurrency(lateFee)} late fee.`,
            'danger',
            nextInstanceSeq + billingCycleNumber,
          );
        } else if (card.paidThisCycle + EPS >= requiredMin) {
          delinquentCycles = 0;
        }
      }

      return {
        ...card,
        balance,
        delinquentCycles,
        paidThisCycle: 0,
        cycleElapsedSeconds: billingCycleElapsed,
      };
    });

    // 4b. Lock utilization & evaluate Credit Score statement close
    const statementSnapshot: GameState = {
      ...state,
      cash,
      creditScore,
      elapsedSeconds: nextElapsed,
      billingCycleNumber,
      billingCycleElapsed,
      cards: nextCards,
      trolley: nextTrolley,
    };
    const summary = evaluateStatementClose(
      statementSnapshot,
      rng,
      nextElapsed,
      {
        cycleFeesCharged,
        autopayPaid,
        missedPayments,
        lateFeesCharged,
        missedPaymentPenalty,
        inflationMultiplier: cycleInflation,
      },
    );
    creditScore = summary.newScore;
    lastStatementSummary = summary;
    billingCycleNumber += 1;

    const deltaSign = summary.finalDelta > 0 ? '+' : '';
    const luckTag = summary.luckTriggered
      ? ` [LUCKY ${summary.luckMultiplier.toFixed(2)}x]`
      : '';
    const missTag =
      missedPayments > 0 ? ` [MISSED ${missedPayments}]` : '';
    const tone: ActivityLogEntry['tone'] =
      missedPayments > 0
        ? 'danger'
        : summary.finalDelta > 0
          ? 'positive'
          : summary.finalDelta < 0
            ? summary.utilizationZone === 'danger'
              ? 'danger'
              : 'warning'
            : 'neutral';
    log = appendLog(
      log,
      nextElapsed,
      `Stmt #${summary.cycleNumber}: ${summary.reason} (${deltaSign}${summary.finalDelta} CS -> ${formatCreditScore(summary.newScore)})${luckTag}${missTag}.`,
      tone,
      nextInstanceSeq + summary.cycleNumber,
    );

    // 4c. Check Win or Bankruptcy right after statement close
    let stmtDebt = 0;
    for (const card of nextCards) {
      stmtDebt += Math.max(0, finiteOrZero(card.balance));
    }
    if (isWinConditionMet(stmtDebt, creditScore)) {
      status = 'won';
      log = appendLog(
        log,
        nextElapsed,
        'SHAMSHACK TRILLIONAIRE! $1T debt reached with Good+ Credit Score!',
        'positive',
        nextInstanceSeq + 1,
      );
      break;
    }

    const postStmtBankruptcy = checkBankruptcy(
      {
        ...statementSnapshot,
        creditScore,
        billingCycleNumber,
        lastStatementSummary,
      },
      missedPayments > 0,
    );
    if (postStmtBankruptcy.bankrupt) {
      status = 'lost';
      bankruptReason = postStmtBankruptcy.reason;
      log = appendLog(
        log,
        nextElapsed,
        `BANKRUPT! ${postStmtBankruptcy.reason ?? 'Out of credit and cash.'}`,
        'danger',
        nextInstanceSeq + 2,
      );
      break;
    }
  }

  // Sync per-card cycle timer to global billing cycle for UI telemetry
  nextCards = nextCards.map((card) => ({
    ...card,
    cycleElapsedSeconds: billingCycleElapsed,
  }));

  // 5. Run Auto-Flipper if unlocked and still running
  let nextInventory = state.inventory;
  let autoFlipCooldown = state.autoFlipCooldown;

  if (status === 'running' && initialStats.autoFlipRate > 0) {
    if (nextInventory.length > 0) {
      autoFlipCooldown -= clampedDt;
      const interval = 1 / initialStats.autoFlipRate;
      let flippedHere = 0;
      let flipCash = 0;

      while (autoFlipCooldown <= 0 && flippedHere < nextInventory.length) {
        const item = nextInventory[flippedHere];
        const buyPrice = Math.max(0, finiteOrZero(item.costPaid));
        const resaleRatio = Math.max(0, finiteOrZero(item.resaleRatio));
        if (buyPrice > 0 && resaleRatio > 0) {
          flipCash += Math.round(
            buyPrice *
              resaleRatio *
              initialStats.sellPower *
              initialStats.perkFlipMultiplier,
          );
        }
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

  // 6. Peak debt, Win condition & Bankruptcy check
  let totalDebt = 0;
  for (const card of nextCards) {
    totalDebt += Math.max(0, finiteOrZero(card.balance));
  }
  const peakDebt = Math.max(state.peakDebt, totalDebt);

  if (status === 'running' && isWinConditionMet(totalDebt, creditScore)) {
    status = 'won';
    log = appendLog(
      log,
      nextElapsed,
      'SHAMSHACK TRILLIONAIRE! $1T debt reached with Good+ Credit Score!',
      'positive',
      nextInstanceSeq + 1,
    );
  }

  const nextState: GameState = {
    ...state,
    rngState: rng.getState(),
    status,
    bankruptReason,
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

  if (nextState.status === 'running') {
    const bankruptcy = checkBankruptcy(nextState, false);
    if (bankruptcy.bankrupt) {
      return {
        ...nextState,
        status: 'lost',
        bankruptReason: bankruptcy.reason,
        log: appendLog(
          nextState.log,
          nextElapsed,
          `BANKRUPT! ${bankruptcy.reason ?? 'Out of credit and cash.'}`,
          'danger',
          nextInstanceSeq + 2,
        ),
      };
    }
  }

  return nextState;
}
