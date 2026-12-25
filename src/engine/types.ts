export const WIN_DEBT_TARGET = 1_000_000_000_000; // $1,000,000,000,000 ($1T)
export const MIN_WIN_CREDIT_SCORE = 670; // Good+
export const CREDIT_SCORE_MIN = 300;
export const CREDIT_SCORE_MAX = 850;
export const DEFAULT_STARTING_CREDIT_SCORE = 680;
export const SAVE_SCHEMA_VERSION = 1;

export type CreditTier = 'Poor' | 'Fair' | 'Good' | 'Very Good' | 'Exceptional';

export type CardTier = 'Starter' | 'Gold' | 'Platinum' | 'Obsidian' | 'Mythic';

export type RunStatus = 'running' | 'won' | 'lost';

export interface CreditCard {
  id: string;
  templateId: string;
  name: string;
  issuer: string;
  tier: CardTier;
  balance: number;
  creditLimit: number;
  apr: number; // Annual Percentage Rate as decimal (e.g. 0.2499 for 24.99%)
  minPaymentRate: number; // Fraction of balance due per billing cycle (e.g. 0.03)
  billingCycleSeconds: number;
  cycleElapsedSeconds: number;
  cashbackRate: number; // Fraction of new charges returned as cash (e.g. 0.02)
  active: boolean;
  delinquentCycles: number;
}

export interface MailerOffer {
  id: string;
  title: string;
  description: string;
  issuer: string;
  offeredLimit: number;
  apr: number;
  signupBonus: number;
  scoreImpact: number; // Immediate hard-pull / promo score delta
  expiresInSeconds: number;
  cardTemplateId: string;
}

export interface Machine {
  id: string;
  name: string;
  description: string;
  count: number;
  baseCost: number;
  costScaling: number;
  debtPerSecond: number;
  cashPerSecond: number;
  utilizationModifier: number;
}

export type ModifierKind = 'perk' | 'curse' | 'synergy';

export interface Modifier {
  id: string;
  name: string;
  description: string;
  kind: ModifierKind;
  stackCount: number;
  params: Record<string, number>;
}

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  purchased: boolean;
  effectKey: string;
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
  utilization: number;
  creditScore: number;
  creditTier: CreditTier;
  cash: number;
  debtPerSecond: number;
  cashPerSecond: number;
  elapsedSeconds: number;
  peakDebt: number;
  winProgress: number; // 0..1 fraction toward $1T
}

export interface GameState {
  version: number;
  seed: number;
  rngState: number;
  status: RunStatus;
  cash: number;
  creditScore: number;
  elapsedSeconds: number;
  peakDebt: number;
  cards: CreditCard[];
  mailers: MailerOffer[];
  machines: Machine[];
  modifiers: Modifier[];
  upgrades: Upgrade[];
  log: ActivityLogEntry[];
}

export interface SavePayload {
  schemaVersion: number;
  savedAt: string;
  state: GameState;
}
