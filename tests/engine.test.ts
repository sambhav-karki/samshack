import { describe, expect, it } from 'vitest';
import {
  buyTrolleyItem,
  buyUpgrade,
  clampCreditScore,
  computeCardPaymentAmount,
  computeStats,
  createInitialState,
  CREDIT_SCORE_MAX,
  CREDIT_SCORE_MIN,
  DEFAULT_STARTING_CASH,
  DEFAULT_STARTING_CREDIT_SCORE,
  DEFAULT_STARTING_SELL_POWER,
  formatCreditScore,
  formatCurrency,
  formatPercent,
  getCreditTier,
  getItemFlipCash,
  getUpgradeCost,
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
  SAVE_STORAGE_KEY,
  saveGame,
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
  minPaymentRate: 0.04,
  billingCycleSeconds: 60,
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
      baseValue: 20,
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
    expect(stats.utilizationZone).toBe('stagnant');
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
      baseValue: 16,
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
    expect(afterBuy.inventory[0].baseValue).toBe(16);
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
      baseValue: 150,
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
          costPaid: 3,
          baseValue: 5,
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
          cost: 3,
          baseValue: 5,
          iconId: 'ramen',
          x: 200,
          speed: 32,
        },
      ],
    };
    expect(buyTrolleyItem(fullState, 'blocked-by-inv')).toBe(fullState);
  });

  it('calculates exact flip payout = ItemBaseValue * SellPower * PerkMultipliers', () => {
    let state = createInitialState(202);
    state = {
      ...state,
      baseSellPower: 1.0,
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
      inventory: [
        {
          instanceId: 'inv-1',
          templateId: 'discount-sneakers',
          name: 'Discount Sneakers',
          shortLabel: 'SNEAKERS',
          rarity: 'uncommon',
          costPaid: 28,
          baseValue: 40,
          iconId: 'sneakers',
          acquiredAtSeconds: 1,
        },
        {
          instanceId: 'inv-2',
          templateId: 'instant-ramen-pack',
          name: 'Instant Ramen Pack',
          shortLabel: 'RAMEN',
          rarity: 'common',
          costPaid: 3,
          baseValue: 5,
          iconId: 'ramen',
          acquiredAtSeconds: 2,
        },
      ],
    };

    const stats = computeStats(state);
    expect(stats.sellPower).toBeCloseTo(1.5, 6);
    expect(stats.perkFlipMultiplier).toBeCloseTo(2.0, 6);
    expect(stats.effectiveFlipMultiplier).toBeCloseTo(3.0, 6);

    // 40 * 1.5 * 2.0 = 120
    expect(getItemFlipCash(state.inventory[0], state)).toBe(120);
    // 5 * 1.5 * 2.0 = 15
    expect(getItemFlipCash(state.inventory[1], state)).toBe(15);

    const afterSingle = sellFlipItem(state, 'inv-1');
    expect(afterSingle.cash).toBe(25 + 120);
    expect(afterSingle.inventory).toHaveLength(1);
    expect(afterSingle.totalItemsFlipped).toBe(1);

    const afterAll = sellAllFlipItems(state);
    expect(afterAll.cash).toBe(25 + 120 + 15);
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
          costPaid: 3,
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
          costPaid: 3,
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
    expect(stats.csRatePerSecond).toBeCloseTo(3.6, 6); // 1.8 * 2.0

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

    // High balance where percentage exceeds $5
    const highBal: GameState = {
      ...state,
      cash: 500,
      cards: [{ ...base.cards[0], creditLimit: 1000, balance: 600 }], // 5% = 30
    };
    expect(computeCardPaymentAmount(highBal, highBal.cards[0].id, 'min')).toBe(
      30,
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

describe('credit score utilization brackets, trolley ticks, and billing cycles', () => {
  it('grows fastest at 1%-14%, slower at 15%-29%, stagnates slightly at 0%, and drops at 30%+ (clamped [200, 850])', () => {
    const makeWithBalance = (balance: number, score = 400): GameState => {
      const s = createInitialState(501);
      return {
        ...s,
        creditScore: score,
        cards: [{ ...s.cards[0], balance, creditLimit: 100, apr: 0 }],
      };
    };

    const stagnantStats = computeStats(makeWithBalance(0, 400));
    const sweetStats = computeStats(makeWithBalance(8, 400));
    const healthyStats = computeStats(makeWithBalance(22, 400));
    const highStats = computeStats(makeWithBalance(45, 400));
    const criticalStats = computeStats(makeWithBalance(80, 400));
    const overLimitStats = computeStats(makeWithBalance(110, 400));

    expect(stagnantStats.utilizationZone).toBe('stagnant');
    expect(stagnantStats.csRatePerSecond).toBeLessThan(0);

    expect(sweetStats.utilizationZone).toBe('sweetspot');
    expect(healthyStats.utilizationZone).toBe('healthy');
    expect(sweetStats.csRatePerSecond).toBeGreaterThan(
      healthyStats.csRatePerSecond,
    );
    expect(healthyStats.csRatePerSecond).toBeGreaterThan(0);

    expect(highStats.utilizationZone).toBe('high');
    expect(highStats.csRatePerSecond).toBeLessThan(0);

    expect(criticalStats.utilizationZone).toBe('critical');
    expect(criticalStats.csRatePerSecond).toBeLessThan(
      highStats.csRatePerSecond,
    );
    expect(overLimitStats.csRatePerSecond).toBeLessThan(
      criticalStats.csRatePerSecond,
    );

    // Tick 2 seconds in each bracket
    const afterSweet = advanceSeconds(makeWithBalance(8, 400), 2.0, 0.25);
    const afterHealthy = advanceSeconds(makeWithBalance(22, 400), 2.0, 0.25);
    const afterZero = advanceSeconds(makeWithBalance(0, 400), 2.0, 0.25);
    const afterHigh = advanceSeconds(makeWithBalance(45, 400), 2.0, 0.25);

    expect(afterSweet.creditScore).toBeCloseTo(403.6, 4);
    expect(afterHealthy.creditScore).toBeCloseTo(401.1, 4);
    expect(afterZero.creditScore).toBeCloseTo(399.84, 4);
    expect(afterHigh.creditScore).toBeCloseTo(397.6, 4);

    // Clamping at floor (200) and ceiling (850)
    const floorHit = advanceSeconds(makeWithBalance(90, 201), 5.0, 0.25);
    expect(floorHit.creditScore).toBe(200);

    const ceilHit = advanceSeconds(makeWithBalance(8, 849), 5.0, 0.25);
    expect(ceilHit.creditScore).toBe(850);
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

  it('auto-pays billing cycle minimum when cash is sufficient and penalizes delinquency when cash is short', () => {
    const base = createInitialState(503);

    // Sufficient cash for auto-pay
    const funded: GameState = {
      ...base,
      cash: 50,
      creditScore: 400,
      cards: [
        {
          ...base.cards[0],
          balance: 10,
          apr: 0,
          billingCycleSeconds: 10,
          cycleElapsedSeconds: 9.8,
        },
      ],
    };
    const afterFunded = tickGame(funded, 0.25);
    expect(afterFunded.cards[0].balance).toBe(5);
    expect(afterFunded.cash).toBe(45);
    expect(afterFunded.cards[0].delinquentCycles).toBe(0);
    expect(afterFunded.creditScore).toBeGreaterThan(402);

    // Insufficient cash -> delinquency + CS penalty
    const broke: GameState = {
      ...base,
      cash: 1,
      creditScore: 400,
      cards: [
        {
          ...base.cards[0],
          balance: 10,
          apr: 0,
          billingCycleSeconds: 10,
          cycleElapsedSeconds: 9.8,
        },
      ],
    };
    const afterBroke = tickGame(broke, 0.25);
    expect(afterBroke.cards[0].delinquentCycles).toBe(1);
    expect(afterBroke.creditScore).toBeLessThan(390);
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
      baseValue: 750,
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

    // At CS 669.0 -> after 0.1s tick, CS = 669.18 (< 670) -> still running!
    const almostWon: GameState = {
      ...base,
      creditScore: 669,
      cards: [highLimitCard],
    };
    const afterShortTick = tickGame(almostWon, 0.1);
    expect(afterShortTick.creditScore).toBeLessThan(670);
    expect(afterShortTick.status).toBe('running');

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
      baseValue: 1_200_000,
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
  it('round-trips a v2 GameState and rejects incompatible schemas', () => {
    const storage = createMemoryStorage();
    let state = createInitialState(808);
    state = advanceSeconds(state, 1.5, 0.25);

    expect(hasSave(storage)).toBe(false);
    expect(saveGame(state, storage)).toBe(true);
    expect(hasSave(storage)).toBe(true);
    expect(loadGame(storage)).toEqual(state);

    // Reject older schema version (v1)
    storage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 1, savedAt: new Date().toISOString(), state }),
    );
    expect(loadGame(storage)).toBeNull();

    clearSave(storage);
    expect(hasSave(storage)).toBe(false);
    expect(loadGame(storage)).toBeNull();
  });
});
