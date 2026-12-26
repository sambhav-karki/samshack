import { describe, expect, it } from 'vitest';
import {
  BILLING_CYCLE_SECONDS,
  buyTrolleyItem,
  buyUpgrade,
  checkBankruptcy,
  clampCreditScore,
  computeBalanceScale,
  computeCardPaymentAmount,
  computeInflationMultiplier,
  computeStatementLuckChance,
  computeStats,
  createInitialState,
  CREDIT_SCORE_MAX,
  CREDIT_SCORE_MIN,
  DEFAULT_STARTING_CASH,
  DEFAULT_STARTING_CREDIT_SCORE,
  DEFAULT_STARTING_SELL_POWER,
  evaluateStatementClose,
  formatCreditScore,
  formatCurrency,
  formatPercent,
  getCardMinimumPayment,
  getCreditTier,
  getItemFlipCash,
  getUpgradeCost,
  getUtilizationBracket,
  hashSeed,
  isWinConditionMet,
  MIN_WIN_CREDIT_SCORE,
  payCard,
  SAVE_SCHEMA_VERSION,
  SeededRng,
  sellAllFlipItems,
  sellFlipItem,
  setActiveCard,
  STARTER_FALLBACK_CATALOG,
  tickGame,
  toggleCardAutopay,
  TROLLEY_ITEM_WIDTH,
  unlockCard,
  WIN_DEBT_TARGET,
  type CardTemplate,
  type GameCatalog,
  type GameState,
  type TrolleyItemInstance,
  type UpgradeTemplate,
} from '../src/engine';
import {
  clearSave,
  hasSave,
  loadGame,
  loadTutorialCompleted,
  SAVE_STORAGE_KEY,
  saveGame,
  saveTutorialCompleted,
  type StorageLike,
} from '../src/storage/saveStore';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function advanceSeconds(
  state: GameState,
  totalSeconds: number,
  step = 0.25,
  catalog: GameCatalog = STARTER_FALLBACK_CATALOG,
): GameState {
  let current = state;
  let remaining = totalSeconds;
  while (remaining > 1e-9) {
    const dt = Math.min(step, remaining);
    current = tickGame(current, dt, catalog);
    remaining -= dt;
  }
  return current;
}

const TEST_GOLD_CARD: CardTemplate = {
  id: 'sham-gold-line',
  name: 'ShamShack Gold Line',
  shortName: 'SHAM GOLD',
  issuer: 'ShamShack Financial',
  tier: 'Gold',
  creditLimit: 2_500,
  apr: 0.2199,
  baseMinPayment: 50,
  minPaymentRate: 0.04,
  cycleFee: 15,
  lateFee: 100,
  billingCycleSeconds: 30,
  cashbackRate: 0.02,
  requiredCreditScore: 580,
  paletteKey: 'gold',
  assetPath: '/assets/cards/sham-gold-line.png',
};

const TEST_CATALOG: GameCatalog = {
  cards: [...STARTER_FALLBACK_CATALOG.cards, TEST_GOLD_CARD],
  items: [
    ...STARTER_FALLBACK_CATALOG.items,
    {
      id: 'lucky-clover-fob',
      name: 'Lucky Clover Keychain',
      shortLabel: 'CLOVER',
      tier: 1,
      rarity: 'rare',
      cost: 15,
      resaleRatio: 0.5,
      baseValue: 8,
      minCreditScore: 200,
      perk: {
        kind: 'luck',
        amount: 0.5,
        label: '+50% Luck',
      },
      iconId: 'clover',
      flavor: 'Plastic shamrock with real odds.',
    },
    {
      id: 'golden-price-gun',
      name: 'Golden Price Gun',
      shortLabel: 'PRICE GUN',
      tier: 2,
      rarity: 'epic',
      cost: 40,
      resaleRatio: 0,
      baseValue: 0,
      minCreditScore: 200,
      perk: {
        kind: 'sell_power',
        amount: 0.5,
        label: '+0.50x Sell Power',
      },
      iconId: 'pricegun',
      flavor: 'Tags everything at boutique prices.',
    },
  ],
  upgrades: [
    ...STARTER_FALLBACK_CATALOG.upgrades,
    {
      id: 'credit-line-bribe',
      name: 'Limit Bump Form',
      description: 'Flat +$100 credit limit on active card.',
      baseCost: 20,
      costScaling: 2.0,
      maxLevel: 3,
      effect: {
        kind: 'credit_limit_flat',
        amount: 100,
        label: '+$100 Credit Limit',
      },
    },
    {
      id: 'vip-bureau-file',
      name: 'VIP Bureau File',
      description: 'Boosts all card limits by +25%.',
      baseCost: 30,
      costScaling: 2.0,
      maxLevel: 2,
      requiredCreditScore: 580,
      effect: {
        kind: 'credit_limit_pct',
        amount: 0.25,
        label: '+25% Credit Limit',
      },
    },
  ],
};

describe('format helpers, credit tiers (200-850), and win condition', () => {
  it('formats compact and exact currencies cleanly', () => {
    expect(formatCurrency(250)).toBe('$250.00');
    expect(formatCurrency(1_500)).toBe('$1.50K');
    expect(formatCurrency(12_340_000)).toBe('$12.34M');
    expect(formatCurrency(1_000_000_000_000)).toBe('$1.00T');
    expect(formatCurrency(-42.5)).toBe('-$42.50');
    expect(formatCurrency(1_500, { compact: false })).toBe('$1,500.00');
  });

  it('clamps credit scores to [200, 850] and maps tiers accurately', () => {
    expect(CREDIT_SCORE_MIN).toBe(200);
    expect(CREDIT_SCORE_MAX).toBe(850);
    expect(clampCreditScore(120)).toBe(200);
    expect(clampCreditScore(200)).toBe(200);
    expect(clampCreditScore(920)).toBe(850);
    expect(formatPercent(0.295)).toBe('29.5%');
    expect(formatCreditScore(150)).toBe('200');
    expect(formatCreditScore(300)).toBe('300');
    expect(formatCreditScore(900)).toBe('850');

    expect(getCreditTier(200)).toBe('Poor');
    expect(getCreditTier(579)).toBe('Poor');
    expect(getCreditTier(580)).toBe('Fair');
    expect(getCreditTier(669)).toBe('Fair');
    expect(getCreditTier(669.9)).toBe('Fair');
    expect(getCreditTier(670)).toBe('Good');
    expect(getCreditTier(739)).toBe('Good');
    expect(getCreditTier(740)).toBe('Very Good');
    expect(getCreditTier(799)).toBe('Very Good');
    expect(getCreditTier(800)).toBe('Exceptional');
    expect(getCreditTier(850)).toBe('Exceptional');
  });

  it('enforces the $1T debt + >= 670 credit score win condition', () => {
    expect(isWinConditionMet(WIN_DEBT_TARGET, MIN_WIN_CREDIT_SCORE)).toBe(true);
    expect(isWinConditionMet(WIN_DEBT_TARGET + 1, 800)).toBe(true);
    expect(isWinConditionMet(WIN_DEBT_TARGET - 1, 850)).toBe(false);
    expect(isWinConditionMet(WIN_DEBT_TARGET, MIN_WIN_CREDIT_SCORE - 1)).toBe(
      false,
    );
  });
});

describe('SeededRng', () => {
  it('produces identical deterministic sequences for the same seed', () => {
    const seed = hashSeed('shamshack-run-1');
    const a = new SeededRng(seed);
    const b = new SeededRng(seed);

    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());

    expect(seqA).toEqual(seqB);
    expect(a.getState()).toBe(b.getState());
  });

  it('respects range and int bounds', () => {
    const rng = new SeededRng(1337);
    for (let i = 0; i < 50; i += 1) {
      const value = rng.int(1, 6);
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(6);
    }
  });
});

describe('createInitialState', () => {
  it('starts at CS 300, ShamShack Credit Builder $100 limit, $25 cash, 1.0x Sell Power, and 3 trolley items', () => {
    const state = createInitialState(42);
    const stats = computeStats(state);

    expect(state.version).toBe(SAVE_SCHEMA_VERSION);
    expect(state.status).toBe('running');
    expect(state.creditScore).toBe(DEFAULT_STARTING_CREDIT_SCORE);
    expect(state.creditScore).toBe(300);
    expect(state.cash).toBe(DEFAULT_STARTING_CASH);
    expect(state.cash).toBe(25);
    expect(state.baseSellPower).toBe(DEFAULT_STARTING_SELL_POWER);
    expect(state.baseSellPower).toBe(1.0);

    expect(state.cards).toHaveLength(1);
    expect(state.activeCardId).toBe('shamshack-credit-builder');
    expect(state.cards[0].name).toBe('ShamShack Credit Builder');
    expect(state.cards[0].creditLimit).toBe(100);
    expect(state.cards[0].balance).toBe(0);

    expect(state.trolley).toHaveLength(3);
    expect(state.trolley[0].x).toBeLessThan(state.trolley[1].x);
    expect(state.trolley[1].x).toBeLessThan(state.trolley[2].x);

    expect(stats.totalDebt).toBe(0);
    expect(stats.totalCreditLimit).toBe(100);
    expect(stats.utilization).toBe(0);
    expect(stats.utilizationZone).toBe('inactive');
    expect(stats.csRatePerSecond).toBe(0);
    expect(state.billingCycleNumber).toBe(1);
    expect(state.billingCycleElapsed).toBe(0);
    expect(state.lastStatementSummary).toBeNull();
    expect(stats.billingCycleNumber).toBe(1);
    expect(stats.billingCycleElapsed).toBe(0);
    expect(stats.billingCycleDuration).toBe(BILLING_CYCLE_SECONDS);
    expect(stats.billingCycleRemaining).toBe(BILLING_CYCLE_SECONDS);
    expect(stats.billingCycleProgress).toBe(0);
    expect(stats.balanceScale).toBeCloseTo(0.35, 6);
    expect(stats.projectedBaseDelta).toBe(-1);
    expect(stats.sellPower).toBe(1.0);
    expect(stats.effectiveFlipMultiplier).toBe(1.0);
  });

  it('is deterministic for identical seeds', () => {
    const a = createInitialState(9001);
    const b = createInitialState(9001);
    expect(a).toEqual(b);
  });
});

describe('trolley buying & inventory flip mechanics', () => {
  it('charges active card, raises debt & utilization, awards cashback, and moves item to flip tray', () => {
    const base = createInitialState(101);
    const targetItem: TrolleyItemInstance = {
      instanceId: 'custom-1',
      templateId: 'thrift-store-tshirt',
      name: 'Thrift Store T-Shirt',
      shortLabel: 'T-SHIRT',
      rarity: 'common',
      cost: 10,
      resaleRatio: 0.4,
      baseValue: 4,
      iconId: 'tshirt',
      x: 200,
      speed: 32,
    };
    const state: GameState = { ...base, trolley: [targetItem] };

    const afterBuy = buyTrolleyItem(state, 'custom-1');
    const stats = computeStats(afterBuy);

    expect(afterBuy.trolley).toHaveLength(0);
    expect(afterBuy.inventory).toHaveLength(1);
    expect(afterBuy.inventory[0].instanceId).toBe('custom-1');
    expect(afterBuy.inventory[0].resaleRatio).toBe(0.4);
    expect(afterBuy.inventory[0].baseValue).toBe(4);
    expect(afterBuy.cards[0].balance).toBe(10);
    // 1% cashback on $10 = $0.10
    expect(afterBuy.cash).toBe(25.1);
    expect(stats.totalDebt).toBe(10);
    expect(stats.utilization).toBeCloseTo(0.1, 6);
    expect(stats.utilizationZone).toBe('sweetspot');
  });

  it('blocks buying items that would exceed the active card credit limit', () => {
    const base = createInitialState(101);
    const expensiveItem: TrolleyItemInstance = {
      instanceId: 'too-big',
      templateId: 'expensive',
      name: 'Suspicious Rolex',
      shortLabel: 'WATCH',
      rarity: 'rare',
      cost: 105,
      resaleRatio: 0.5,
      baseValue: 53,
      iconId: 'watch',
      x: 200,
      speed: 32,
    };
    const state: GameState = { ...base, trolley: [expensiveItem] };

    const afterAttempt = buyTrolleyItem(state, 'too-big');
    expect(afterAttempt).toBe(state);
    expect(afterAttempt.cards[0].balance).toBe(0);
    expect(afterAttempt.inventory).toHaveLength(0);

    // Also blocks flippable item when inventory is full
    const fullState: GameState = {
      ...base,
      maxInventory: 1,
      inventory: [
        {
          instanceId: 'existing',
          templateId: 'instant-ramen-pack',
          name: 'Instant Ramen Pack',
          shortLabel: 'RAMEN',
          rarity: 'common',
          costPaid: 4,
          resaleRatio: 0.5,
          baseValue: 2,
          iconId: 'ramen',
          acquiredAtSeconds: 0,
        },
      ],
      trolley: [
        {
          instanceId: 'blocked-by-inv',
          templateId: 'instant-ramen-pack',
          name: 'Instant Ramen Pack',
          shortLabel: 'RAMEN',
          rarity: 'common',
          cost: 4,
          resaleRatio: 0.5,
          baseValue: 2,
          iconId: 'ramen',
          x: 200,
          speed: 32,
        },
      ],
    };
    expect(buyTrolleyItem(fullState, 'blocked-by-inv')).toBe(fullState);
  });

  it('calculates exact flip payout = Math.round(buyPrice * resaleRatio * sellPower * perkFlipMultiplier)', () => {
    let state = createInitialState(202);
    state = {
      ...state,
      baseSellPower: 1.0,
      inventory: [
        {
          instanceId: 'inv-1',
          templateId: 'discount-sneakers',
          name: 'Discount Sneakers',
          shortLabel: 'SNEAKERS',
          rarity: 'uncommon',
          costPaid: 40,
          resaleRatio: 0.45,
          baseValue: 18,
          iconId: 'sneakers',
          acquiredAtSeconds: 1,
        },
        {
          instanceId: 'inv-2',
          templateId: 'instant-ramen-pack',
          name: 'Instant Ramen Pack',
          shortLabel: 'RAMEN',
          rarity: 'common',
          costPaid: 10,
          resaleRatio: 0.5,
          baseValue: 5,
          iconId: 'ramen',
          acquiredAtSeconds: 2,
        },
      ],
    };

    // At 1.0x Sell Power, normal items depreciate and sell BELOW buy price!
    expect(getItemFlipCash(state.inventory[0], state)).toBe(18); // Math.round(40 * 0.45 * 1.0 * 1.0)
    expect(getItemFlipCash(state.inventory[0], state)).toBeLessThan(state.inventory[0].costPaid);
    expect(getItemFlipCash(state.inventory[1], state)).toBe(5); // Math.round(10 * 0.5 * 1.0 * 1.0)

    // Stack Sell Power + Flip Multiplier perks -> items flip for PROFIT above buy price!
    const boosted: GameState = {
      ...state,
      perks: [
        {
          id: 'perk-sp',
          name: 'Hustle',
          kind: 'sell_power',
          amountPerStack: 0.5,
          count: 1, // sellPower = 1.5
        },
        {
          id: 'perk-fm',
          name: 'Viral Listing',
          kind: 'flip_multiplier',
          amountPerStack: 0.25,
          count: 4, // perkFlipMultiplier = 1 + 1.0 = 2.0
        },
      ],
    };

    const stats = computeStats(boosted);
    expect(stats.sellPower).toBeCloseTo(1.5, 6);
    expect(stats.perkFlipMultiplier).toBeCloseTo(2.0, 6);
    expect(stats.effectiveFlipMultiplier).toBeCloseTo(3.0, 6);

    // Math.round(40 * 0.45 * 1.5 * 2.0) = 54 (> $40 costPaid = profit!)
    expect(getItemFlipCash(boosted.inventory[0], boosted)).toBe(54);
    expect(getItemFlipCash(boosted.inventory[0], boosted)).toBeGreaterThan(
      boosted.inventory[0].costPaid,
    );
    // Math.round(10 * 0.5 * 1.5 * 2.0) = 15 (> $10 costPaid = profit!)
    expect(getItemFlipCash(boosted.inventory[1], boosted)).toBe(15);

    const afterSingle = sellFlipItem(boosted, 'inv-1');
    expect(afterSingle.cash).toBe(25 + 54);
    expect(afterSingle.inventory).toHaveLength(1);
    expect(afterSingle.totalItemsFlipped).toBe(1);

    const afterAll = sellAllFlipItems(boosted);
    expect(afterAll.cash).toBe(25 + 54 + 15);
    expect(afterAll.inventory).toHaveLength(0);
    expect(afterAll.totalItemsFlipped).toBe(2);
  });
});

describe('perks, upgrades, and auto-flipper', () => {
  it('applies flat and percentage credit limit perks immediately upon purchase', () => {
    const base = createInitialState(303);
    const flatPerkItem: TrolleyItemInstance = {
      instanceId: 'perk-limit-1',
      templateId: 'limit-letter',
      name: 'Limit Increase Letter',
      shortLabel: 'LIMIT+',
      rarity: 'rare',
      cost: 10,
      resaleRatio: 0,
      baseValue: 0,
      perk: {
        kind: 'credit_limit_flat',
        amount: 150,
        label: '+$150 Credit Limit',
      },
      iconId: 'letter',
      x: 180,
      speed: 32,
    };
    const pctPerkItem: TrolleyItemInstance = {
      instanceId: 'perk-limit-2',
      templateId: 'vip-override',
      name: 'VIP Limit Override',
      shortLabel: 'LIM x1.2',
      rarity: 'epic',
      cost: 10,
      resaleRatio: 0,
      baseValue: 0,
      perk: {
        kind: 'credit_limit_pct',
        amount: 0.2,
        label: '+20% Credit Limit',
      },
      iconId: 'vip',
      x: 260,
      speed: 32,
    };

    let state: GameState = {
      ...base,
      trolley: [flatPerkItem, pctPerkItem],
    };

    state = buyTrolleyItem(state, 'perk-limit-1');
    expect(state.cards[0].creditLimit).toBe(250); // 100 + 150
    expect(state.inventory).toHaveLength(0); // baseValue === 0 goes straight to perks

    state = buyTrolleyItem(state, 'perk-limit-2');
    expect(state.cards[0].creditLimit).toBe(300); // 250 * 1.2
  });

  it('buys upgrades with scaling cost, max level, and credit score gates', () => {
    const upgrade: UpgradeTemplate = TEST_CATALOG.upgrades.find(
      (u) => u.id === 'credit-line-bribe',
    )!;
    expect(getUpgradeCost(upgrade, 0)).toBe(20);
    expect(getUpgradeCost(upgrade, 1)).toBe(40);
    expect(getUpgradeCost(upgrade, 2)).toBe(80);

    let state: GameState = {
      ...createInitialState(304, TEST_CATALOG),
      cash: 500,
    };

    // VIP upgrade requires CS 580, blocked at 300
    const blockedVip = buyUpgrade(state, 'vip-bureau-file', TEST_CATALOG);
    expect(blockedVip).toBe(state);

    // Buy flat limit upgrade 3 times (maxLevel = 3)
    state = buyUpgrade(state, 'credit-line-bribe', TEST_CATALOG);
    state = buyUpgrade(state, 'credit-line-bribe', TEST_CATALOG);
    state = buyUpgrade(state, 'credit-line-bribe', TEST_CATALOG);
    expect(state.upgradeLevels['credit-line-bribe']).toBe(3);
    expect(state.cards[0].creditLimit).toBe(400); // 100 + 3*100
    expect(state.cash).toBe(500 - 20 - 40 - 80);

    // 4th buy blocked by maxLevel
    const blockedMax = buyUpgrade(state, 'credit-line-bribe', TEST_CATALOG);
    expect(blockedMax).toBe(state);

    // Unlock CS 580 and buy VIP +25% limit upgrade
    state = { ...state, creditScore: 600 };
    state = buyUpgrade(state, 'vip-bureau-file', TEST_CATALOG);
    expect(state.cards[0].creditLimit).toBe(500); // 400 * 1.25
  });

  it('auto-flips inventory items during tickGame when auto_flipper perk is active', () => {
    let state = createInitialState(305);
    state = {
      ...state,
      perks: [
        {
          id: 'upgrade-auto-flip-rig',
          name: 'Auto-Flip Rig',
          kind: 'auto_flipper',
          amountPerStack: 0.5,
          count: 2, // 1.0 item per second
        },
      ],
      inventory: [
        {
          instanceId: 'a1',
          templateId: 'instant-ramen-pack',
          name: 'Instant Ramen Pack',
          shortLabel: 'RAMEN',
          rarity: 'common',
          costPaid: 20,
          resaleRatio: 0.5,
          baseValue: 10,
          iconId: 'ramen',
          acquiredAtSeconds: 0,
        },
        {
          instanceId: 'a2',
          templateId: 'instant-ramen-pack',
          name: 'Instant Ramen Pack',
          shortLabel: 'RAMEN',
          rarity: 'common',
          costPaid: 24,
          resaleRatio: 0.5,
          baseValue: 12,
          iconId: 'ramen',
          acquiredAtSeconds: 0,
        },
      ],
    };

    const afterTwoSec = advanceSeconds(state, 2.0, 0.25);
    expect(afterTwoSec.inventory).toHaveLength(0);
    expect(afterTwoSec.totalItemsFlipped).toBe(2);
    expect(afterTwoSec.cash).toBe(25 + 10 + 12);
  });

  it('applies luck and cs_multiplier perks to stats and CS growth', () => {
    const base = createInitialState(306);
    const boosted: GameState = {
      ...base,
      cards: [{ ...base.cards[0], balance: 8 }], // 8% sweetspot
      perks: [
        {
          id: 'p-luck',
          name: 'Clover',
          kind: 'luck',
          amountPerStack: 1.5,
          count: 1,
        },
        {
          id: 'p-cs',
          name: 'Bureau Sweet-Talk',
          kind: 'cs_multiplier',
          amountPerStack: 0.5,
          count: 2, // csMultiplier = 2.0
        },
      ],
    };

    const stats = computeStats(boosted);
    expect(stats.luck).toBeCloseTo(2.5, 6);
    expect(stats.csMultiplier).toBeCloseTo(2.0, 6);
    expect(stats.csRatePerSecond).toBe(0);
    // $8 debt => balanceScale 0.35, baseDelta +6, csMultiplier 2.0 => round(4.2) = +4
    expect(stats.projectedBaseDelta).toBe(4);

    // Verify higher luck yields more rare/epic perk spawns over 120s of deterministic ticks
    const countRareSpawns = (luckBonus: number) => {
      let s: GameState = {
        ...createInitialState(999, TEST_CATALOG),
        perks:
          luckBonus > 0
            ? [
                {
                  id: 'luck-boost',
                  name: 'Clover',
                  kind: 'luck',
                  amountPerStack: luckBonus,
                  count: 1,
                },
              ]
            : [],
      };
      const seenRare = new Set<string>();
      for (let i = 0; i < 480; i += 1) {
        s = tickGame(s, 0.25, TEST_CATALOG);
        for (const item of s.trolley) {
          if (item.rarity === 'rare' || item.rarity === 'epic') {
            seenRare.add(item.instanceId);
          }
        }
      }
      return seenRare.size;
    };

    expect(countRareSpawns(5)).toBeGreaterThan(countRareSpawns(0));
  });
});

describe('payCard modes (min, sweetspot, custom)', () => {
  it('pays minimum due with min mode, capped by cash and balance', () => {
    const base = createInitialState(401);
    const state: GameState = {
      ...base,
      cash: 50,
      cards: [{ ...base.cards[0], balance: 80 }], // 5% of 80 = 4 -> floor min $5
    };

    expect(computeCardPaymentAmount(state, state.cards[0].id, 'min')).toBe(5);
    const afterMin = payCard(state, state.cards[0].id, 'min');
    expect(afterMin.cards[0].balance).toBe(75);
    expect(afterMin.cash).toBe(45);
    expect(afterMin.totalPaidOff).toBe(5);

    // High balance where percentage exceeds $5 (3% of $600 = $18)
    const highBal: GameState = {
      ...state,
      cash: 500,
      cards: [{ ...base.cards[0], creditLimit: 1000, balance: 600 }],
    };
    expect(computeCardPaymentAmount(highBal, highBal.cards[0].id, 'min')).toBe(
      18,
    );
  });

  it('pays exact amount in sweetspot mode to land utilization at 8% (inside 1%-14%)', () => {
    const base = createInitialState(402);
    const state: GameState = {
      ...base,
      cash: 100,
      cards: [{ ...base.cards[0], balance: 60, creditLimit: 100 }], // 60% util
    };

    const sweetAmount = computeCardPaymentAmount(
      state,
      state.cards[0].id,
      'sweetspot',
    );
    expect(sweetAmount).toBe(52); // 60 -> 8 (8% of 100)

    const afterPay = payCard(state, state.cards[0].id, 'sweetspot');
    const stats = computeStats(afterPay);
    expect(afterPay.cards[0].balance).toBe(8);
    expect(afterPay.cash).toBe(48);
    expect(stats.utilization).toBeCloseTo(0.08, 6);
    expect(stats.utilization).toBeGreaterThanOrEqual(0.01);
    expect(stats.utilization).toBeLessThanOrEqual(0.14);
    expect(stats.utilizationZone).toBe('sweetspot');

    // Already at 8% -> sweetspot returns 0
    expect(
      computeCardPaymentAmount(afterPay, afterPay.cards[0].id, 'sweetspot'),
    ).toBe(0);
  });

  it('clamps custom payments to [0, min(cash, balance)]', () => {
    const base = createInitialState(403);
    const state: GameState = {
      ...base,
      cash: 20,
      cards: [{ ...base.cards[0], balance: 50 }],
    };

    expect(
      computeCardPaymentAmount(state, state.cards[0].id, 'custom', -10),
    ).toBe(0);
    expect(
      computeCardPaymentAmount(state, state.cards[0].id, 'custom', 12.5),
    ).toBe(12.5);
    expect(
      computeCardPaymentAmount(state, state.cards[0].id, 'custom', 999),
    ).toBe(20);

    const afterPay = payCard(state, state.cards[0].id, 'custom', 12.5);
    expect(afterPay.cards[0].balance).toBe(37.5);
    expect(afterPay.cash).toBe(7.5);
  });
});

describe('billing-cycle credit score rebalance, trolley ticks, and card cycles', () => {
  it('does NOT change Credit Score mid-cycle (29.9s) and closes statement at 30s', () => {
    const base = createInitialState(501);
    const state: GameState = {
      ...base,
      creditScore: 300,
      cards: [
        {
          ...base.cards[0],
          balance: 13, // +$2 cycleFee -> $15, -$5 autopay -> $10 (10% sweetspot)
          creditLimit: 100,
          apr: 0,
          cycleFee: 2,
          autopayMin: true,
        },
      ],
    };

    // Tick 29.9s (119 * 0.25s = 29.75s, plus 0.15s = 29.9s)
    const at299 = tickGame(advanceSeconds(state, 29.75, 0.25), 0.15);
    expect(at299.billingCycleElapsed).toBeCloseTo(29.9, 6);
    expect(at299.billingCycleNumber).toBe(1);
    expect(at299.creditScore).toBe(300);
    expect(at299.lastStatementSummary).toBeNull();
    expect(computeStats(at299).csRatePerSecond).toBe(0);
    expect(computeStats(at299).billingCycleRemaining).toBeCloseTo(0.1, 6);

    // Tick final 0.1s -> reaches 30.0s -> statement #1 closes!
    const at300 = tickGame(at299, 0.1);
    expect(at300.billingCycleNumber).toBe(2);
    expect(at300.billingCycleElapsed).toBeCloseTo(0, 6);
    expect(at300.lastStatementSummary).not.toBeNull();

    const summary = at300.lastStatementSummary!;
    expect(summary.cycleNumber).toBe(1);
    expect(summary.cycleFeesCharged).toBe(2);
    expect(summary.autopayPaid).toBe(5);
    expect(summary.missedPayments).toBe(0);
    expect(summary.lateFeesCharged).toBe(0);
    expect(summary.missedPaymentPenalty).toBe(0);
    expect(summary.inflationMultiplier).toBe(1);
    expect(summary.utilization).toBeCloseTo(0.1, 6);
    expect(summary.utilizationZone).toBe('sweetspot');
    expect(summary.balanceScale).toBeCloseTo(0.35, 6);
    expect(summary.baseDelta).toBe(6);
    expect(summary.reason).toBe('1-14% Sweet Spot');
    expect(summary.previousScore).toBe(300);
    expect(summary.newScore).toBe(at300.creditScore);
    expect(summary.finalDelta).toBe(summary.newScore - 300);
    expect(summary.finalDelta).toBeGreaterThan(0);
    expect(typeof summary.luckTriggered).toBe('boolean');
    expect(summary.closedAtSeconds).toBeCloseTo(30, 5);
  });

  it('evaluates all 5 utilization brackets accurately (0%, 1-14%, 15-29%, 30-74%, 75%+) and clamps [200, 850]', () => {
    expect(getUtilizationBracket(0, 0)).toEqual({
      zone: 'inactive',
      baseDelta: -2,
      reason: '0% Inactive',
    });
    expect(getUtilizationBracket(0.005, 0.5)).toEqual({
      zone: 'inactive',
      baseDelta: -2,
      reason: '0% Inactive',
    });
    expect(getUtilizationBracket(0.01, 1)).toEqual({
      zone: 'sweetspot',
      baseDelta: 6,
      reason: '1-14% Sweet Spot',
    });
    expect(getUtilizationBracket(0.14, 14)).toEqual({
      zone: 'sweetspot',
      baseDelta: 6,
      reason: '1-14% Sweet Spot',
    });
    expect(getUtilizationBracket(0.15, 15)).toEqual({
      zone: 'healthy',
      baseDelta: 3,
      reason: '15-29% Healthy',
    });
    expect(getUtilizationBracket(0.29, 29)).toEqual({
      zone: 'healthy',
      baseDelta: 3,
      reason: '15-29% Healthy',
    });
    expect(getUtilizationBracket(0.3, 30)).toEqual({
      zone: 'warning',
      baseDelta: -5,
      reason: '30-74% Warning',
    });
    expect(getUtilizationBracket(0.74, 74)).toEqual({
      zone: 'warning',
      baseDelta: -5,
      reason: '30-74% Warning',
    });
    expect(getUtilizationBracket(0.75, 75)).toEqual({
      zone: 'danger',
      baseDelta: -12,
      reason: '75%+ Danger',
    });
    expect(getUtilizationBracket(1.05, 105)).toEqual({
      zone: 'danger',
      baseDelta: -12,
      reason: '75%+ Danger',
    });

    // Find a deterministic seed that does NOT trigger luck at base luck=1.0 (chance 0.15)
    let nonLuckySeed = 1;
    for (let s = 1; s < 100; s += 1) {
      if (!new SeededRng(s).chance(computeStatementLuckChance(1.0))) {
        nonLuckySeed = s;
        break;
      }
    }

    const makeWithBalance = (balance: number, limit = 100, score = 400): GameState => {
      const base = createInitialState(501);
      return {
        ...base,
        creditScore: score,
        cards: [{ ...base.cards[0], balance, creditLimit: limit, apr: 0, billingCycleSeconds: 999 }],
      };
    };

    const inactive = evaluateStatementClose(makeWithBalance(0, 100, 400), new SeededRng(nonLuckySeed));
    const sweet = evaluateStatementClose(makeWithBalance(100, 1000, 400), new SeededRng(nonLuckySeed));
    const healthy = evaluateStatementClose(makeWithBalance(200, 1000, 400), new SeededRng(nonLuckySeed));
    const warning = evaluateStatementClose(makeWithBalance(500, 1000, 400), new SeededRng(nonLuckySeed));
    const danger = evaluateStatementClose(makeWithBalance(800, 1000, 400), new SeededRng(nonLuckySeed));

    expect(inactive.baseDelta).toBe(-2);
    expect(inactive.utilizationZone).toBe('inactive');
    expect(inactive.finalDelta).toBe(-1); // round(-2 * 0.35)

    expect(sweet.baseDelta).toBe(6);
    expect(sweet.utilizationZone).toBe('sweetspot');
    expect(sweet.finalDelta).toBe(6); // balanceScale(100) = 1.0 -> round(6 * 1.0)

    expect(healthy.baseDelta).toBe(3);
    expect(healthy.utilizationZone).toBe('healthy');
    expect(healthy.finalDelta).toBeGreaterThan(0);

    expect(warning.baseDelta).toBe(-5);
    expect(warning.utilizationZone).toBe('warning');
    expect(warning.finalDelta).toBeLessThan(0);

    expect(danger.baseDelta).toBe(-12);
    expect(danger.utilizationZone).toBe('danger');
    expect(danger.finalDelta).toBeLessThan(warning.finalDelta);

    // Clamping at floor (200) and ceiling (850) on statement close
    const floorHit = evaluateStatementClose(
      makeWithBalance(9000, 10000, 205),
      new SeededRng(nonLuckySeed),
    );
    expect(floorHit.newScore).toBe(200);
    expect(floorHit.finalDelta).toBe(-5);

    const ceilHit = evaluateStatementClose(
      makeWithBalance(10000, 100000, 845),
      new SeededRng(nonLuckySeed),
    );
    expect(ceilHit.newScore).toBe(850);
    expect(ceilHit.finalDelta).toBe(5);
  });

  it('scales CS delta by Total Balance: $15 changes CS much less than $10,000 at the same utilization bracket', () => {
    expect(computeBalanceScale(0)).toBeCloseTo(0.35, 6);
    expect(computeBalanceScale(15)).toBeCloseTo(0.35, 6);
    expect(computeBalanceScale(100)).toBeCloseTo(1.0, 6);
    expect(computeBalanceScale(10_000)).toBeCloseTo(3.0, 6);

    let nonLuckySeed = 1;
    for (let s = 1; s < 100; s += 1) {
      if (!new SeededRng(s).chance(computeStatementLuckChance(1.0))) {
        nonLuckySeed = s;
        break;
      }
    }

    const base = createInitialState(510);
    // Both at exact 10% utilization (sweetspot, baseDelta = +6)
    const lowBalanceState: GameState = {
      ...base,
      creditScore: 400,
      cards: [{ ...base.cards[0], balance: 15, creditLimit: 150, apr: 0 }],
    };
    const highBalanceState: GameState = {
      ...base,
      creditScore: 400,
      cards: [{ ...base.cards[0], balance: 10_000, creditLimit: 100_000, apr: 0 }],
    };

    const lowSummary = evaluateStatementClose(lowBalanceState, new SeededRng(nonLuckySeed));
    const highSummary = evaluateStatementClose(highBalanceState, new SeededRng(nonLuckySeed));

    expect(lowSummary.utilization).toBeCloseTo(0.1, 6);
    expect(highSummary.utilization).toBeCloseTo(0.1, 6);
    expect(lowSummary.balanceScale).toBeCloseTo(0.35, 6);
    expect(highSummary.balanceScale).toBeCloseTo(3.0, 6);
    expect(lowSummary.finalDelta).toBe(2); // round(6 * 0.35 = 2.1) = +2
    expect(highSummary.finalDelta).toBe(18); // round(6 * 3.0 = 18.0) = +18
    expect(highSummary.finalDelta).toBeGreaterThan(lowSummary.finalDelta * 5);
  });

  it('applies Luck at statement close: multiplies positive gains (1.25x-2.0x) and cushions negative drops (0.5x-0.85x)', () => {
    expect(computeStatementLuckChance(1.0)).toBeCloseTo(0.15, 6);
    expect(computeStatementLuckChance(2.0)).toBeCloseTo(0.35, 6);
    expect(computeStatementLuckChance(10.0)).toBeCloseTo(0.85, 6);

    // Find deterministic seeds: one lucky and one unlucky at base luck = 1.0
    let luckySeed = -1;
    let unluckySeed = -1;
    for (let s = 1; s < 500; s += 1) {
      const triggered = new SeededRng(s).chance(computeStatementLuckChance(1.0));
      if (triggered && luckySeed === -1) luckySeed = s;
      if (!triggered && unluckySeed === -1) unluckySeed = s;
      if (luckySeed !== -1 && unluckySeed !== -1) break;
    }
    expect(luckySeed).toBeGreaterThan(0);
    expect(unluckySeed).toBeGreaterThan(0);

    const base = createInitialState(512);

    // Positive bracket (10% sweetspot, $10,000 debt => balanceScale 3.0, non-lucky = +18)
    const posState: GameState = {
      ...base,
      creditScore: 400,
      cards: [{ ...base.cards[0], balance: 10_000, creditLimit: 100_000, apr: 0 }],
    };
    const posHighLuckState: GameState = {
      ...posState,
      perks: [{ id: 'mega-clover', name: 'Mega Clover', kind: 'luck', amountPerStack: 4.0, count: 1 }],
    };

    const posUnlucky = evaluateStatementClose(posState, new SeededRng(unluckySeed));
    const posLucky = evaluateStatementClose(posState, new SeededRng(luckySeed));
    const posHighLucky = evaluateStatementClose(posHighLuckState, new SeededRng(luckySeed));

    expect(posUnlucky.luckTriggered).toBe(false);
    expect(posUnlucky.luckMultiplier).toBe(1.0);
    expect(posUnlucky.finalDelta).toBe(18);

    expect(posLucky.luckTriggered).toBe(true);
    expect(posLucky.luckMultiplier).toBeGreaterThanOrEqual(1.25);
    expect(posLucky.luckMultiplier).toBeLessThanOrEqual(2.0);
    expect(posLucky.finalDelta).toBeGreaterThan(posUnlucky.finalDelta);

    expect(posHighLucky.luckTriggered).toBe(true);
    expect(posHighLucky.luckMultiplier).toBeGreaterThanOrEqual(posLucky.luckMultiplier);
    expect(posHighLucky.luckMultiplier).toBeLessThanOrEqual(2.0);
    expect(posHighLucky.finalDelta).toBeGreaterThanOrEqual(posLucky.finalDelta);

    // Negative bracket (80% danger, $10,000 debt => balanceScale 3.0, non-lucky = -36)
    const negState: GameState = {
      ...base,
      creditScore: 500,
      cards: [{ ...base.cards[0], balance: 10_000, creditLimit: 12_500, apr: 0 }],
    };
    const negHighLuckState: GameState = {
      ...negState,
      perks: [{ id: 'mega-clover', name: 'Mega Clover', kind: 'luck', amountPerStack: 4.0, count: 1 }],
    };

    const negUnlucky = evaluateStatementClose(negState, new SeededRng(unluckySeed));
    const negLucky = evaluateStatementClose(negState, new SeededRng(luckySeed));
    const negHighLucky = evaluateStatementClose(negHighLuckState, new SeededRng(luckySeed));

    expect(negUnlucky.luckTriggered).toBe(false);
    expect(negUnlucky.luckMultiplier).toBe(1.0);
    expect(negUnlucky.finalDelta).toBe(-36);

    expect(negLucky.luckTriggered).toBe(true);
    expect(negLucky.luckMultiplier).toBeGreaterThanOrEqual(0.5);
    expect(negLucky.luckMultiplier).toBeLessThanOrEqual(0.85);
    // Softened negative drop is closer to 0 (strictly greater than -36)
    expect(negLucky.finalDelta).toBeGreaterThan(negUnlucky.finalDelta);
    expect(negLucky.finalDelta).toBeLessThan(0);

    expect(negHighLucky.luckTriggered).toBe(true);
    expect(negHighLucky.luckMultiplier).toBeGreaterThanOrEqual(0.5);
    expect(negHighLucky.luckMultiplier).toBeLessThanOrEqual(negLucky.luckMultiplier);
    expect(negHighLucky.finalDelta).toBeGreaterThanOrEqual(negLucky.finalDelta);
  });

  it('clamps large dt to 0.25s, scrolls & despawns trolley items, and spawns new items', () => {
    const start = createInitialState(502);
    const firstX = start.trolley[0].x;
    const speed = start.trolley[0].speed;

    // Pass huge dt = 10s -> must clamp to 0.25s
    const afterHugeDt = tickGame(start, 10);
    expect(afterHugeDt.elapsedSeconds).toBeCloseTo(0.25, 6);
    expect(afterHugeDt.trolley[0].x).toBeCloseTo(firstX - speed * 0.25, 6);

    // Run 20 seconds: initial items scroll off (< -TROLLEY_ITEM_WIDTH) and new ones spawn
    const after20s = advanceSeconds(start, 20, 0.25);
    expect(after20s.nextInstanceSeq).toBeGreaterThan(start.nextInstanceSeq);
    for (const item of after20s.trolley) {
      expect(item.x).toBeGreaterThanOrEqual(-TROLLEY_ITEM_WIDTH);
    }
  });

  it('auto-pays card minimum due at billing cycle close and charges lateFee + CS penalty when cash is insufficient', () => {
    const base = createInitialState(503);

    // Sufficient cash for autopay at billing cycle close
    const funded: GameState = {
      ...base,
      cash: 50,
      creditScore: 400,
      billingCycleElapsed: BILLING_CYCLE_SECONDS - 0.1,
      cards: [
        {
          ...base.cards[0],
          balance: 10,
          apr: 0,
          cycleFee: 2,
          baseMinPayment: 5,
          minPaymentRate: 0.03,
          lateFee: 15,
          autopayMin: true,
        },
      ],
    };
    const afterFunded = tickGame(funded, 0.25);
    // $10 + $2 cycleFee = $12; autopay deducts $5 -> balance = $7, cash = $45
    expect(afterFunded.cards[0].balance).toBe(7);
    expect(afterFunded.cash).toBe(45);
    expect(afterFunded.cards[0].delinquentCycles).toBe(0);
    expect(afterFunded.lastStatementSummary?.cycleFeesCharged).toBe(2);
    expect(afterFunded.lastStatementSummary?.autopayPaid).toBe(5);
    expect(afterFunded.lastStatementSummary?.missedPayments).toBe(0);
    // Utilization locked at 7% sweetspot -> CS increases!
    expect(afterFunded.creditScore).toBeGreaterThan(400);

    // Insufficient cash -> Missed Payment! Adds $15 lateFee, increments delinquency, -25 CS penalty
    const broke: GameState = {
      ...base,
      cash: 1,
      creditScore: 400,
      billingCycleElapsed: BILLING_CYCLE_SECONDS - 0.1,
      cards: [
        {
          ...base.cards[0],
          balance: 10,
          apr: 0,
          cycleFee: 2,
          baseMinPayment: 5,
          minPaymentRate: 0.03,
          lateFee: 15,
          autopayMin: true,
        },
      ],
    };
    const afterBroke = tickGame(broke, 0.25);
    // $10 + $2 cycleFee + $15 lateFee = $27, cash untouched ($1)
    expect(afterBroke.cards[0].balance).toBe(27);
    expect(afterBroke.cash).toBe(1);
    expect(afterBroke.cards[0].delinquentCycles).toBe(1);
    expect(afterBroke.lastStatementSummary?.missedPayments).toBe(1);
    expect(afterBroke.lastStatementSummary?.lateFeesCharged).toBe(15);
    expect(afterBroke.lastStatementSummary?.missedPaymentPenalty).toBe(25);
    expect(afterBroke.creditScore).toBeLessThan(380);
  });
});

describe('card unlocking and active card switching', () => {
  it('gates card unlocks by Credit Score and allows switching active card', () => {
    let state = createInitialState(601, TEST_CATALOG);

    // Blocked at CS 300 (Gold requires 580)
    expect(unlockCard(state, TEST_GOLD_CARD.id, TEST_CATALOG)).toBe(state);

    // Raise CS to 580 -> unlocks Gold Line
    state = { ...state, creditScore: 580 };
    state = unlockCard(state, TEST_GOLD_CARD.id, TEST_CATALOG);
    expect(state.cards).toHaveLength(2);
    expect(computeStats(state).totalCreditLimit).toBe(100 + 2_500);

    // Duplicate unlock is a no-op
    expect(unlockCard(state, TEST_GOLD_CARD.id, TEST_CATALOG)).toBe(state);

    // Switch active card to Gold Line and charge a $500 item (impossible on $100 starter card)
    state = setActiveCard(state, TEST_GOLD_CARD.id);
    expect(state.activeCardId).toBe(TEST_GOLD_CARD.id);

    const bigItem: TrolleyItemInstance = {
      instanceId: 'big-gold-item',
      templateId: 'pallet',
      name: 'Liquidation Pallet',
      shortLabel: 'PALLET',
      rarity: 'rare',
      cost: 500,
      resaleRatio: 0.5,
      baseValue: 250,
      iconId: 'pallet',
      x: 200,
      speed: 32,
    };
    state = buyTrolleyItem({ ...state, trolley: [bigItem] }, 'big-gold-item');
    const goldCard = state.cards.find((c) => c.id === TEST_GOLD_CARD.id)!;
    expect(goldCard.balance).toBe(500);
    expect(state.inventory).toHaveLength(1);
  });
});

describe('win condition ($1T debt AND CS >= 670)', () => {
  it('does NOT win at $1T debt when CS is 669, and DOES win when CS reaches 670', () => {
    const base = createInitialState(701);
    const highLimitCard = {
      ...base.cards[0],
      creditLimit: 10_000_000_000_000, // $10T limit -> $1T debt is 10% (sweetspot)
      balance: WIN_DEBT_TARGET,
      apr: 0,
    };

    // At CS 669.0 -> mid-cycle tick leaves CS = 669 -> still running!
    const almostWon: GameState = {
      ...base,
      creditScore: 669,
      cards: [highLimitCard],
    };
    const afterShortTick = tickGame(almostWon, 0.1);
    expect(afterShortTick.creditScore).toBe(669);
    expect(afterShortTick.status).toBe('running');

    // When the 30s billing cycle closes in sweetspot at $1T debt, CS crosses >= 670 -> transitions to 'won'!
    const afterCycleClose = advanceSeconds(almostWon, BILLING_CYCLE_SECONDS, 0.25);
    expect(afterCycleClose.creditScore).toBeGreaterThanOrEqual(670);
    expect(afterCycleClose.status).toBe('won');

    // At CS 670.0 -> immediately transitions to 'won'
    const atThreshold: GameState = {
      ...base,
      creditScore: 670,
      cards: [highLimitCard],
    };
    const afterWinTick = tickGame(atThreshold, 0.1);
    expect(afterWinTick.status).toBe('won');
    expect(computeStats(afterWinTick).winProgress).toBe(1);
  });

  it('triggers win immediately when a trolley purchase pushes totalDebt to $1T at CS >= 670', () => {
    const base = createInitialState(702);
    const finalBuy: TrolleyItemInstance = {
      instanceId: 'final-trillion',
      templateId: 'island',
      name: 'Sovereign Debt Bond',
      shortLabel: 'BOND',
      rarity: 'legendary',
      cost: 1_000_000,
      resaleRatio: 0.5,
      baseValue: 500_000,
      iconId: 'bond',
      x: 220,
      speed: 32,
    };
    const state: GameState = {
      ...base,
      creditScore: 700,
      cards: [
        {
          ...base.cards[0],
          creditLimit: 5_000_000_000_000,
          balance: WIN_DEBT_TARGET - 1_000_000,
        },
      ],
      trolley: [finalBuy],
    };

    const wonState = buyTrolleyItem(state, 'final-trillion');
    expect(wonState.status).toBe('won');
    expect(computeStats(wonState).totalDebt).toBe(WIN_DEBT_TARGET);
  });
});

describe('saveStore', () => {
  it('round-trips a v4 GameState and rejects incompatible schemas or invalid billing/card fields', () => {
    const storage = createMemoryStorage();
    let state = createInitialState(808);
    state = advanceSeconds(state, 1.5, 0.25);

    expect(SAVE_SCHEMA_VERSION).toBe(4);
    expect(SAVE_STORAGE_KEY).toBe('shamshack_save_v4');
    expect(hasSave(storage)).toBe(false);
    expect(saveGame(state, storage)).toBe(true);
    expect(hasSave(storage)).toBe(true);
    expect(loadGame(storage)).toEqual(state);

    // Reject older schema version (v3)
    storage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 3, savedAt: new Date().toISOString(), state }),
    );
    expect(loadGame(storage)).toBeNull();

    // Reject v4 save missing billingCycleNumber / bankruptReason
    const corrupted = { ...state } as Partial<GameState>;
    delete corrupted.bankruptReason;
    storage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 4, savedAt: new Date().toISOString(), state: corrupted }),
    );
    expect(loadGame(storage)).toBeNull();

    clearSave(storage);
    expect(hasSave(storage)).toBe(false);
    expect(loadGame(storage)).toBeNull();
  });
});

describe('SHAM-007: resale depreciation, cashback bonus, autopay/fees, 5-cycle inflation, and bankruptcy', () => {
  it('depreciates normal items below buy price at 1.0x Sell Power, flips rare items for profit, and turns profitable with Sell Power perks', () => {
    const base = createInitialState(901);

    // Normal item ($20 cost, 0.40 resaleRatio) -> sells for $8 (< $20) at 1.0x Sell Power
    const normalItem = { cost: 20, resaleRatio: 0.4 };
    expect(getItemFlipCash(normalItem, base)).toBe(8);
    expect(getItemFlipCash(normalItem, base)).toBeLessThan(normalItem.cost);

    // Rare flipper item ($20 cost, 1.15 resaleRatio) -> sells for $23 (> $20) even at 1.0x
    const rareFlipper = { cost: 20, resaleRatio: 1.15 };
    expect(getItemFlipCash(rareFlipper, base)).toBe(23);
    expect(getItemFlipCash(rareFlipper, base)).toBeGreaterThan(rareFlipper.cost);

    // Pure perk item (resaleRatio === 0) -> returns 0
    expect(getItemFlipCash({ cost: 50, resaleRatio: 0 }, base)).toBe(0);

    // Stack Sell Power to 3.0x -> normal $20 item (0.40 ratio) flips for Math.round(20 * 0.4 * 3.0) = $24 (PROFIT!)
    const stacked: GameState = {
      ...base,
      perks: [
        {
          id: 'perk-sp-stack',
          name: 'Mega Hustle',
          kind: 'sell_power',
          amountPerStack: 0.5,
          count: 4, // 1.0 + 2.0 = 3.0x
        },
      ],
    };
    expect(getItemFlipCash(normalItem, stacked)).toBe(24);
    expect(getItemFlipCash(normalItem, stacked)).toBeGreaterThan(normalItem.cost);
  });

  it('applies cashback_bonus perks on top of card cashbackRate during trolley purchases', () => {
    const base = createInitialState(902);
    const item: TrolleyItemInstance = {
      instanceId: 'cb-item',
      templateId: 'thrift-store-tshirt',
      name: 'Thrift Store T-Shirt',
      shortLabel: 'T-SHIRT',
      rarity: 'common',
      cost: 50,
      resaleRatio: 0.4,
      baseValue: 20,
      iconId: 'tshirt',
      x: 150,
      speed: 32,
    };
    const state: GameState = {
      ...base,
      cash: 25,
      trolley: [item],
      perks: [
        {
          id: 'cb-boost',
          name: 'Cashback Skimmer',
          kind: 'cashback_bonus',
          amountPerStack: 0.04,
          count: 1, // +4% cashback bonus -> 1% card + 4% bonus = 5% total
        },
      ],
    };

    expect(computeStats(state).cashbackBonus).toBeCloseTo(0.04, 6);
    const afterBuy = buyTrolleyItem(state, 'cb-item');
    // 5% of $50 = $2.50 cashback -> cash = $27.50
    expect(afterBuy.cash).toBe(27.5);
  });

  it('scales minimum payments per card tier, charges cycleFee before utilization lock, and supports toggleCardAutopay + manual paidThisCycle', () => {
    let state = createInitialState(903, TEST_CATALOG);
    state = { ...state, creditScore: 600, cash: 500 };
    state = unlockCard(state, TEST_GOLD_CARD.id, TEST_CATALOG);

    const starter = state.cards.find((c) => c.id === 'shamshack-credit-builder')!;
    const gold = state.cards.find((c) => c.id === TEST_GOLD_CARD.id)!;

    // Higher-tier Gold card requires higher minimum payment than Starter
    expect(getCardMinimumPayment({ ...starter, balance: 0 })).toBe(0);
    expect(getCardMinimumPayment({ ...starter, balance: 3 })).toBe(3); // capped by balance
    expect(getCardMinimumPayment({ ...starter, balance: 80 })).toBe(5); // baseMinPayment $5 > ceil(2.4)
    expect(getCardMinimumPayment({ ...gold, balance: 500 })).toBe(50); // baseMinPayment $50 > ceil(20)
    expect(getCardMinimumPayment({ ...gold, balance: 2000 })).toBe(80); // ceil(2000 * 0.04) = 80 > 50
    expect(computeStats(state).totalCycleFees).toBe(2 + 15);

    // toggleCardAutopay flips autopayMin cleanly per card
    expect(starter.autopayMin).toBe(true);
    expect(gold.autopayMin).toBe(true);
    state = toggleCardAutopay(state, starter.id);
    expect(state.cards.find((c) => c.id === starter.id)!.autopayMin).toBe(false);
    expect(state.cards.find((c) => c.id === gold.id)!.autopayMin).toBe(true);
    state = toggleCardAutopay(state, starter.id);
    expect(state.cards.find((c) => c.id === starter.id)!.autopayMin).toBe(true);

    // Verify cycleFee is added BEFORE utilization is locked:
    // Single card, autopay OFF, $0 balance, $100 limit, $10 cycleFee -> cycleFee adds $10 -> 10% sweetspot!
    const feeUtilTest: GameState = {
      ...createInitialState(904),
      creditScore: 400,
      cash: 100,
      billingCycleElapsed: BILLING_CYCLE_SECONDS - 0.1,
      cards: [
        {
          ...createInitialState(904).cards[0],
          balance: 0,
          creditLimit: 100,
          cycleFee: 10,
          autopayMin: false,
          apr: 0,
        },
      ],
    };
    const afterFeeUtil = tickGame(feeUtilTest, 0.25);
    expect(afterFeeUtil.cards[0].balance).toBe(10);
    expect(afterFeeUtil.lastStatementSummary?.cycleFeesCharged).toBe(10);
    expect(afterFeeUtil.lastStatementSummary?.utilization).toBeCloseTo(0.1, 6);
    expect(afterFeeUtil.lastStatementSummary?.utilizationZone).toBe('sweetspot');
    expect(afterFeeUtil.lastStatementSummary?.missedPayments).toBe(0);

    // Autopay OFF + carried balance ($40) without manual payment -> Missed Payment!
    const manualMissState: GameState = {
      ...createInitialState(905),
      creditScore: 450,
      cash: 200,
      billingCycleElapsed: BILLING_CYCLE_SECONDS - 0.1,
      cards: [
        {
          ...createInitialState(905).cards[0],
          balance: 40,
          creditLimit: 100,
          cycleFee: 2,
          baseMinPayment: 5,
          minPaymentRate: 0.03,
          lateFee: 15,
          autopayMin: false,
          paidThisCycle: 0,
          apr: 0,
        },
      ],
    };
    const afterManualMiss = tickGame(manualMissState, 0.25);
    expect(afterManualMiss.cards[0].balance).toBe(40 + 2 + 15);
    expect(afterManualMiss.cards[0].delinquentCycles).toBe(1);
    expect(afterManualMiss.lastStatementSummary?.missedPayments).toBe(1);
    expect(afterManualMiss.lastStatementSummary?.lateFeesCharged).toBe(15);
    expect(afterManualMiss.lastStatementSummary?.missedPaymentPenalty).toBe(25);
    expect(afterManualMiss.creditScore).toBeLessThan(425);

    // Autopay OFF + manual payment >= requiredMin -> NO missed payment, and paidThisCycle resets to 0!
    const manualPaid = payCard(manualMissState, manualMissState.cards[0].id, 'min');
    expect(manualPaid.cards[0].paidThisCycle).toBe(5);
    const afterManualOk = tickGame(manualPaid, 0.25);
    expect(afterManualOk.lastStatementSummary?.missedPayments).toBe(0);
    expect(afterManualOk.lastStatementSummary?.lateFeesCharged).toBe(0);
    expect(afterManualOk.cards[0].paidThisCycle).toBe(0);
    expect(afterManualOk.cards[0].delinquentCycles).toBe(0);
  });

  it('applies 5-cycle inflation (1.0x cycles 1-5, 1.2x cycle 6, 1.44x cycle 11) and scales spawned trolley item prices', () => {
    expect(computeInflationMultiplier(1)).toBe(1);
    expect(computeInflationMultiplier(5)).toBe(1);
    expect(computeInflationMultiplier(6)).toBe(1.2);
    expect(computeInflationMultiplier(10)).toBe(1.2);
    expect(computeInflationMultiplier(11)).toBe(1.44);
    expect(computeInflationMultiplier(16)).toBe(1.728);

    const singleItemCatalog: GameCatalog = {
      cards: STARTER_FALLBACK_CATALOG.cards,
      upgrades: [],
      items: [
        {
          id: 'test-brick',
          name: 'Test Brick',
          shortLabel: 'BRICK',
          tier: 1,
          rarity: 'common',
          cost: 10,
          resaleRatio: 0.5,
          baseValue: 5,
          minCreditScore: 200,
          iconId: 'brick',
          flavor: 'A $10 benchmark brick.',
        },
      ],
    };

    const spawnAtCycle = (cycle: number) => {
      const base = createInitialState(906, singleItemCatalog);
      const ready: GameState = {
        ...base,
        billingCycleNumber: cycle,
        trolley: [],
        trolleySpawnCooldown: 0.05,
        cards: [{ ...base.cards[0], creditLimit: 500 }],
      };
      expect(computeStats(ready).inflationMultiplier).toBe(
        computeInflationMultiplier(cycle),
      );
      const next = tickGame(ready, 0.1, singleItemCatalog);
      expect(next.trolley).toHaveLength(1);
      return next.trolley[0];
    };

    const c1 = spawnAtCycle(1);
    expect(c1.cost).toBe(10);
    expect(c1.baseValue).toBe(5);

    const c6 = spawnAtCycle(6);
    expect(c6.cost).toBe(12); // round(10 * 1.2)
    expect(c6.baseValue).toBe(6); // round(12 * 0.5)

    const c11 = spawnAtCycle(11);
    expect(c11.cost).toBe(14); // round(10 * 1.44 = 14.4) = 14
    expect(c11.baseValue).toBe(7); // round(14 * 0.5)
  });

  it('triggers bankruptcy (status = lost) when unable to afford any trolley item with empty Flip Tray, AND on default with $0 cash and maxed cards', () => {
    // Condition 2: Empty flip tray + cash + availableCredit < cheapest trolley item
    const base = createInitialState(907);
    const strapped: GameState = {
      ...base,
      cash: 2,
      inventory: [],
      cards: [{ ...base.cards[0], creditLimit: 100, balance: 97, apr: 0 }], // $3 available -> $2 + $3 = $5 < $10
      trolley: [
        {
          instanceId: 'pricey-1',
          templateId: 'thrift-store-tshirt',
          name: 'Thrift Store T-Shirt',
          shortLabel: 'T-SHIRT',
          rarity: 'common',
          cost: 10,
          resaleRatio: 0.4,
          baseValue: 4,
          iconId: 'tshirt',
          x: 200,
          speed: 32,
        },
      ],
    };

    expect(checkBankruptcy(strapped, false)).toEqual({
      bankrupt: true,
      reason: 'No flip items left and cannot afford any trolley item.',
    });

    const lostOnTick = tickGame(strapped, 0.1);
    expect(lostOnTick.status).toBe('lost');
    expect(lostOnTick.bankruptReason).toBe(
      'No flip items left and cannot afford any trolley item.',
    );

    // NOT bankrupt if Flip Tray still has a sellable item!
    const withFlipItem: GameState = {
      ...strapped,
      inventory: [
        {
          instanceId: 'lifeline',
          templateId: 'thrift-store-tshirt',
          name: 'Thrift Store T-Shirt',
          shortLabel: 'T-SHIRT',
          rarity: 'common',
          costPaid: 10,
          resaleRatio: 0.4,
          baseValue: 4,
          iconId: 'tshirt',
          acquiredAtSeconds: 1,
        },
      ],
    };
    expect(checkBankruptcy(withFlipItem, false).bankrupt).toBe(false);
    expect(tickGame(withFlipItem, 0.1).status).toBe('running');

    // Condition 2 triggered immediately after buyTrolleyItem when buying a pure perk leaves $0 available + insufficient cash
    const lastGasp: GameState = {
      ...base,
      cash: 0,
      inventory: [],
      cards: [{ ...base.cards[0], creditLimit: 100, balance: 90, cashbackRate: 0, apr: 0 }],
      trolley: [
        {
          instanceId: 'pure-perk-drain',
          templateId: 'four-leaf-receipt',
          name: 'Four-Leaf Receipt',
          shortLabel: 'RECEIPT',
          rarity: 'rare',
          cost: 10,
          resaleRatio: 0,
          baseValue: 0,
          perk: { kind: 'luck', amount: 0.25, label: '+25% Luck' },
          iconId: 'receipt',
          x: 100,
          speed: 32,
        },
        {
          instanceId: 'unaffordable-next',
          templateId: 'thrift-store-tshirt',
          name: 'Thrift Store T-Shirt',
          shortLabel: 'T-SHIRT',
          rarity: 'common',
          cost: 10,
          resaleRatio: 0.4,
          baseValue: 4,
          iconId: 'tshirt',
          x: 260,
          speed: 32,
        },
      ],
    };
    const lostOnBuy = buyTrolleyItem(lastGasp, 'pure-perk-drain');
    expect(lostOnBuy.status).toBe('lost');
    expect(lostOnBuy.bankruptReason).toBe(
      'No flip items left and cannot afford any trolley item.',
    );

    // Condition 1: Defaulted on statement close with $0 cash and all cards maxed out (even with items in inventory)
    const defaultMaxed: GameState = {
      ...base,
      cash: 0,
      creditScore: 400,
      billingCycleElapsed: BILLING_CYCLE_SECONDS - 0.1,
      cards: [
        {
          ...base.cards[0],
          creditLimit: 100,
          balance: 100,
          cycleFee: 2,
          lateFee: 15,
          autopayMin: true,
          apr: 0,
        },
      ],
      inventory: [
        {
          instanceId: 'held-item',
          templateId: 'thrift-store-tshirt',
          name: 'Thrift Store T-Shirt',
          shortLabel: 'T-SHIRT',
          rarity: 'common',
          costPaid: 10,
          resaleRatio: 0.4,
          baseValue: 4,
          iconId: 'tshirt',
          acquiredAtSeconds: 1,
        },
      ],
      trolley: [],
    };
    const lostOnDefault = tickGame(defaultMaxed, 0.25);
    expect(lostOnDefault.status).toBe('lost');
    expect(lostOnDefault.bankruptReason).toBe(
      'Defaulted with $0 cash and all cards maxed out.',
    );
    expect(lostOnDefault.lastStatementSummary?.missedPayments).toBe(1);
  });

  it('persists tutorialCompleted in saveStore across clearSave() new-run resets', () => {
    const storage = createMemoryStorage();
    expect(loadTutorialCompleted(storage)).toBe(false);

    const state = createInitialState(1234);
    expect(saveGame(state, storage)).toBe(true);
    expect(saveTutorialCompleted(true, storage)).toBe(true);
    expect(loadTutorialCompleted(storage)).toBe(true);

    // Clearing a run save must NOT wipe the tutorialCompleted flag
    clearSave(storage);
    expect(hasSave(storage)).toBe(false);
    expect(loadTutorialCompleted(storage)).toBe(true);
  });
});
