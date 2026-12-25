export const WIN_DEBT_TARGET = 1_000_000_000_000; // $1,000,000,000,000 ($1T)
export const MIN_WIN_CREDIT_SCORE = 670; // Good+
export const CREDIT_SCORE_MIN = 200;
export const CREDIT_SCORE_MAX = 850;
export const DEFAULT_STARTING_CREDIT_SCORE = 300;
export const DEFAULT_STARTING_CASH = 25;
export const DEFAULT_STARTING_SELL_POWER = 1.0;
export const TROLLEY_TRACK_WIDTH = 448;
export const TROLLEY_ITEM_WIDTH = 64;
export const DEFAULT_MAX_INVENTORY = 12;
export const BILLING_CYCLE_SECONDS = 30;
export const SAVE_SCHEMA_VERSION = 4;

export type CreditTier = 'Poor' | 'Fair' | 'Good' | 'Very Good' | 'Exceptional';

export type CardTier = 'Starter' | 'Gold' | 'Platinum' | 'Obsidian' | 'Mythic';

export type RunStatus = 'running' | 'won' | 'lost';

export type PerkKind =
  | 'sell_power'
  | 'credit_limit_flat'
  | 'credit_limit_pct'
  | 'luck'
  | 'auto_flipper'
  | 'cs_multiplier'
  | 'flip_multiplier'
  | 'cashback_bonus';

export interface PerkEffect {
  kind: PerkKind;
  amount: number;
  label: string;
}

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface TrolleyItemTemplate {
  id: string;
  name: string;
  shortLabel: string;
  tier: number;
  rarity: ItemRarity;
  cost: number;
  resaleRatio: number;
  baseValue: number;
  minCreditScore: number;
  minCreditLimit?: number;
  perk?: PerkEffect;
  iconId: string;
  flavor: string;
}

export interface TrolleyItemInstance {
  instanceId: string;
  templateId: string;
  name: string;
  shortLabel: string;
  rarity: ItemRarity;
  cost: number;
  resaleRatio: number;
  baseValue: number;
  perk?: PerkEffect;
  iconId: string;
  x: number;
  speed: number;
}

export interface InventoryItem {
  instanceId: string;
  templateId: string;
  name: string;
  shortLabel: string;
  rarity: ItemRarity;
  costPaid: number;
  resaleRatio: number;
  baseValue: number;
  iconId: string;
  acquiredAtSeconds: number;
}

export interface CardTemplate {
  id: string;
  name: string;
  shortName: string;
  issuer: string;
  tier: CardTier;
  creditLimit: number;
  apr: number; // Annual Percentage Rate as decimal (e.g. 0.2499 for 24.99%)
  baseMinPayment: number; // Flat minimum floor due per billing cycle
  minPaymentRate: number; // Fraction of balance due per billing cycle (e.g. 0.03)
  cycleFee: number; // Flat fee added to card balance every billing cycle close
  lateFee: number; // Penalty fee added to balance on missed minimum payment
  billingCycleSeconds: number;
  cashbackRate: number; // Fraction of new charges returned as cash (e.g. 0.02)
  requiredCreditScore: number;
  paletteKey: string;
  assetPath: string; // '/assets/cards/<id>.png'
}

export interface CreditCard {
  id: string;
  templateId: string;
  name: string;
  shortName: string;
  issuer: string;
  tier: CardTier;
  balance: number;
  creditLimit: number;
  apr: number;
  baseMinPayment: number;
  minPaymentRate: number;
  cycleFee: number;
  lateFee: number;
  autopayMin: boolean;
  paidThisCycle: number;
  billingCycleSeconds: number;
  cycleElapsedSeconds: number;
  cashbackRate: number;
  active: boolean;
  delinquentCycles: number;
  paletteKey: string;
  assetPath: string;
}

export interface UpgradeTemplate {
  id: string;
  name: string;
  description: string;
  baseCost: number;
  costScaling: number;
  maxLevel: number;
  effect: PerkEffect;
  requiredCreditScore?: number;
}

export interface PerkStack {
  id: string;
  name: string;
  kind: PerkKind;
  amountPerStack: number;
  count: number;
}

export interface GameCatalog {
  items: readonly TrolleyItemTemplate[];
  cards: readonly CardTemplate[];
  upgrades: readonly UpgradeTemplate[];
}

export type PayCardMode = 'min' | 'sweetspot' | 'custom';

export type UtilizationZone =
  | 'inactive'
  | 'sweetspot'
  | 'healthy'
  | 'warning'
  | 'danger';

export interface StatementSummary {
  cycleNumber: number;
  utilization: number;
  utilizationZone: UtilizationZone;
  balanceScale: number;
  luckTriggered: boolean;
  luckMultiplier: number;
  baseDelta: number;
  finalDelta: number;
  previousScore: number;
  newScore: number;
  reason: string;
  closedAtSeconds: number;
  cycleFeesCharged: number;
  autopayPaid: number;
  missedPayments: number;
  lateFeesCharged: number;
  missedPaymentPenalty: number;
  inflationMultiplier: number;
}

export interface ActivityLogEntry {
  id: string;
  timestampSeconds: number;
  message: string;
  tone: 'neutral' | 'positive' | 'warning' | 'danger';
}

export interface GameStats {
  totalDebt: number;
  totalCreditLimit: number;
  totalAvailableCredit: number;
  totalCycleFees: number;
  utilization: number;
  utilizationZone: UtilizationZone;
  creditScore: number;
  creditTier: CreditTier;
  csRatePerSecond: number;
  billingCycleNumber: number;
  billingCycleElapsed: number;
  billingCycleDuration: number;
  billingCycleRemaining: number;
  billingCycleProgress: number;
  inflationMultiplier: number;
  balanceScale: number;
  projectedBaseDelta: number;
  cash: number;
  cashbackBonus: number;
  sellPower: number;
  perkFlipMultiplier: number;
  effectiveFlipMultiplier: number;
  luck: number;
  csMultiplier: number;
  autoFlipRate: number;
  elapsedSeconds: number;
  peakDebt: number;
  winProgress: number; // 0..1 fraction toward $1T
}

export interface GameState {
  version: number;
  seed: number;
  rngState: number;
  status: RunStatus;
  bankruptReason: string | null;
  cash: number;
  creditScore: number;
  baseSellPower: number;
  elapsedSeconds: number;
  billingCycleNumber: number;
  billingCycleElapsed: number;
  lastStatementSummary: StatementSummary | null;
  peakDebt: number;
  activeCardId: string;
  cards: CreditCard[];
  trolley: TrolleyItemInstance[];
  trolleySpawnCooldown: number;
  inventory: InventoryItem[];
  maxInventory: number;
  autoFlipCooldown: number;
  perks: PerkStack[];
  upgradeLevels: Record<string, number>;
  totalItemsFlipped: number;
  totalPaidOff: number;
  nextInstanceSeq: number;
  log: ActivityLogEntry[];
}

export interface SavePayload {
  schemaVersion: number;
  savedAt: string;
  state: GameState;
}
