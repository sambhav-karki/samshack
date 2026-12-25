import { describe, expect, it } from 'vitest';
import { ITEM_ICON_IDS } from '../src/components/ItemIcon';
import {
  CREDIT_CARDS,
  SHAMSHACK_CATALOG,
  TROLLEY_ITEMS,
  UPGRADES,
} from '../src/data';
import {
  buyTrolleyItem,
  buyUpgrade,
  computeStats,
  createInitialState,
  CREDIT_SCORE_MAX,
  CREDIT_SCORE_MIN,
  getUpgradeCost,
  MIN_WIN_CREDIT_SCORE,
  setActiveCard,
  STARTER_CARD_TEMPLATE,
  tickGame,
  unlockCard,
  WIN_DEBT_TARGET,
  type CardTier,
  type ItemRarity,
  type PerkKind,
} from '../src/engine';

const VALID_CARD_TIERS: readonly CardTier[] = [
  'Starter',
  'Gold',
  'Platinum',
  'Obsidian',
  'Mythic',
];

const VALID_RARITIES: readonly ItemRarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
];

const ALL_PERK_KINDS: readonly PerkKind[] = [
  'sell_power',
  'credit_limit_flat',
  'credit_limit_pct',
  'luck',
  'auto_flipper',
  'cs_multiplier',
  'flip_multiplier',
  'cashback_bonus',
];

const KEBAB_CASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

describe('SHAMSHACK_CATALOG structural & ID integrity', () => {
  it('exports unified catalog referencing the exact catalog arrays', () => {
    expect(SHAMSHACK_CATALOG.cards).toBe(CREDIT_CARDS);
    expect(SHAMSHACK_CATALOG.items).toBe(TROLLEY_ITEMS);
    expect(SHAMSHACK_CATALOG.upgrades).toBe(UPGRADES);
  });

  it('has unique kebab-case IDs across cards, items, and upgrades', () => {
    const cardIds = CREDIT_CARDS.map((c) => c.id);
    const itemIds = TROLLEY_ITEMS.map((i) => i.id);
    const upgradeIds = UPGRADES.map((u) => u.id);

    expect(new Set(cardIds).size).toBe(cardIds.length);
    expect(new Set(itemIds).size).toBe(itemIds.length);
    expect(new Set(upgradeIds).size).toBe(upgradeIds.length);

    const allIds = [...cardIds, ...itemIds, ...upgradeIds];
    expect(new Set(allIds).size).toBe(allIds.length);

    for (const id of allIds) {
      expect(id).toMatch(KEBAB_CASE_RE);
    }
  });
});

describe('CREDIT_CARDS catalog', () => {
  it('defines 8 escalating cards starting with ShamShack Credit Builder ($100 limit, CS <= 300)', () => {
    expect(CREDIT_CARDS).toHaveLength(8);

    const starter = CREDIT_CARDS[0];
    expect(starter.id).toBe(STARTER_CARD_TEMPLATE.id);
    expect(starter.id).toBe('shamshack-credit-builder');
    expect(starter.name).toBe('ShamShack Credit Builder');
    expect(starter.creditLimit).toBe(100);
    expect(starter.tier).toBe('Starter');
    expect(starter.requiredCreditScore).toBeLessThanOrEqual(300);
  });

  it('enforces valid assetPath, crisp shortName, distinct paletteKey, and strictly scaling tiers', () => {
    const paletteKeys = new Set<string>();
    const representedTiers = new Set<CardTier>();

    for (let i = 0; i < CREDIT_CARDS.length; i += 1) {
      const card = CREDIT_CARDS[i];

      expect(VALID_CARD_TIERS).toContain(card.tier);
      representedTiers.add(card.tier);

      expect(card.assetPath).toBe(`/assets/cards/${card.id}.png`);
      expect(card.shortName.length).toBeGreaterThan(0);
      expect(card.shortName.length).toBeLessThanOrEqual(14);
      expect(card.paletteKey.length).toBeGreaterThan(0);
      paletteKeys.add(card.paletteKey);

      expect(Number.isFinite(card.creditLimit)).toBe(true);
      expect(card.creditLimit).toBeGreaterThan(0);
      expect(Number.isFinite(card.apr)).toBe(true);
      expect(card.apr).toBeGreaterThanOrEqual(0);
      expect(card.apr).toBeLessThanOrEqual(1);
      expect(Number.isFinite(card.baseMinPayment)).toBe(true);
      expect(card.baseMinPayment).toBeGreaterThan(0);
      expect(Number.isFinite(card.minPaymentRate)).toBe(true);
      expect(card.minPaymentRate).toBeGreaterThan(0);
      expect(card.minPaymentRate).toBeLessThanOrEqual(0.5);
      expect(Number.isFinite(card.cycleFee)).toBe(true);
      expect(card.cycleFee).toBeGreaterThan(0);
      expect(Number.isFinite(card.lateFee)).toBe(true);
      expect(card.lateFee).toBeGreaterThan(0);
      expect(Number.isFinite(card.billingCycleSeconds)).toBe(true);
      expect(card.billingCycleSeconds).toBeGreaterThan(0);
      expect(Number.isFinite(card.cashbackRate)).toBe(true);
      expect(card.cashbackRate).toBeGreaterThanOrEqual(0);
      expect(card.cashbackRate).toBeLessThan(0.5);
      expect(card.requiredCreditScore).toBeGreaterThanOrEqual(CREDIT_SCORE_MIN);
      expect(card.requiredCreditScore).toBeLessThanOrEqual(CREDIT_SCORE_MAX);

      if (i > 0) {
        const prev = CREDIT_CARDS[i - 1];
        expect(card.creditLimit).toBeGreaterThan(prev.creditLimit);
        expect(card.requiredCreditScore).toBeGreaterThan(
          prev.requiredCreditScore,
        );
        expect(card.baseMinPayment).toBeGreaterThan(prev.baseMinPayment);
        expect(card.minPaymentRate).toBeGreaterThan(prev.minPaymentRate);
        expect(card.cycleFee).toBeGreaterThan(prev.cycleFee);
        expect(card.lateFee).toBeGreaterThan(prev.lateFee);
      }
    }

    expect(paletteKeys.size).toBe(CREDIT_CARDS.length);
    for (const tier of VALID_CARD_TIERS) {
      expect(representedTiers.has(tier)).toBe(true);
    }
  });

  it('provides enough total unlockable credit limit to reach $1T debt comfortably', () => {
    const totalLimit = CREDIT_CARDS.reduce(
      (sum, card) => sum + card.creditLimit,
      0,
    );
    expect(totalLimit).toBeGreaterThanOrEqual(WIN_DEBT_TARGET);
    // At least $2T so players can hold $1T debt at <= 50% utilization while maintaining CS >= 670
    expect(totalLimit).toBeGreaterThanOrEqual(WIN_DEBT_TARGET * 2);
  });
});

describe('TROLLEY_ITEMS catalog', () => {
  it('contains at least 30 valid items including all 6 requested starter items', () => {
    expect(TROLLEY_ITEMS.length).toBeGreaterThanOrEqual(30);

    const requiredStarterNames = [
      'Instant Ramen Pack',
      'Gas Station Lighter',
      'Thrift Store T-Shirt',
      'Used Phone Charger',
      'Cracked Headphones',
      'Discount Sneakers',
    ];

    for (const name of requiredStarterNames) {
      const item = TROLLEY_ITEMS.find((entry) => entry.name === name);
      expect(item, `Missing starter item: ${name}`).toBeDefined();
      expect(item!.minCreditScore).toBeLessThanOrEqual(300);
      expect(item!.cost).toBeLessThanOrEqual(100);
      expect(item!.resaleRatio).toBeGreaterThanOrEqual(0.25);
      expect(item!.resaleRatio).toBeLessThanOrEqual(0.6);
      expect(item!.baseValue).toBe(
        Math.round(item!.cost * item!.resaleRatio),
      );
      expect(item!.baseValue).toBeLessThan(item!.cost);
    }
  });

  it('enforces realistic depreciation on >= 65% of sellables, rare flippers in [0.85, 1.30], and >= 2 cashback items', () => {
    const iconIds = new Set<string>();

    for (const item of TROLLEY_ITEMS) {
      iconIds.add(item.iconId);
      expect(Number.isFinite(item.resaleRatio)).toBe(true);
      expect(item.resaleRatio).toBeGreaterThanOrEqual(0);
      expect(item.baseValue).toBe(Math.round(item.cost * item.resaleRatio));

      if (item.resaleRatio === 0) {
        expect(item.baseValue).toBe(0);
        expect(item.perk).toBeDefined();
      }

      if (item.rarity === 'common' || item.rarity === 'uncommon') {
        expect(item.resaleRatio).toBeGreaterThanOrEqual(0.25);
        expect(item.resaleRatio).toBeLessThanOrEqual(0.6);
      }
    }

    const sellableItems = TROLLEY_ITEMS.filter((item) => item.resaleRatio > 0);
    const depreciatingItems = sellableItems.filter(
      (item) => item.resaleRatio >= 0.25 && item.resaleRatio <= 0.6,
    );
    expect(sellableItems.length).toBeGreaterThan(0);
    expect(depreciatingItems.length / sellableItems.length).toBeGreaterThanOrEqual(
      0.65,
    );

    const rareFlippers = sellableItems.filter(
      (item) =>
        (item.rarity === 'rare' ||
          item.rarity === 'epic' ||
          item.rarity === 'legendary') &&
        item.resaleRatio >= 0.85 &&
        item.resaleRatio <= 1.3,
    );
    expect(rareFlippers.length).toBeGreaterThanOrEqual(4);

    const cashbackItems = TROLLEY_ITEMS.filter(
      (item) => item.perk?.kind === 'cashback_bonus',
    );
    expect(cashbackItems.length).toBeGreaterThanOrEqual(2);
    expect(iconIds.size).toBe(TROLLEY_ITEMS.length);

    // Every catalog item has a dedicated 16x16 pixel sprite blueprint in ItemIcon.tsx
    expect(ITEM_ICON_IDS).toHaveLength(TROLLEY_ITEMS.length);
    for (const item of TROLLEY_ITEMS) {
      expect(
        ITEM_ICON_IDS,
        `Missing 16x16 pixel icon in ItemIcon.tsx for ${item.id}`,
      ).toContain(item.id);
    }
  });

  it('validates numeric bounds, rarities, perk integrity, and tier coverage across all cards', () => {
    const itemPerkKinds = new Set<PerkKind>();

    for (const item of TROLLEY_ITEMS) {
      expect(VALID_RARITIES).toContain(item.rarity);
      expect(Number.isInteger(item.tier)).toBe(true);
      expect(item.tier).toBeGreaterThanOrEqual(1);
      expect(Number.isFinite(item.cost)).toBe(true);
      expect(item.cost).toBeGreaterThan(0);
      expect(Number.isFinite(item.baseValue)).toBe(true);
      expect(item.baseValue).toBeGreaterThanOrEqual(0);
      expect(item.minCreditScore).toBeGreaterThanOrEqual(CREDIT_SCORE_MIN);
      expect(item.minCreditScore).toBeLessThanOrEqual(CREDIT_SCORE_MAX);
      expect(item.shortLabel.length).toBeGreaterThan(0);
      expect(item.shortLabel.length).toBeLessThanOrEqual(10);
      expect(item.iconId.length).toBeGreaterThan(0);
      expect(item.flavor.length).toBeGreaterThan(0);

      if (item.minCreditLimit !== undefined) {
        expect(Number.isFinite(item.minCreditLimit)).toBe(true);
        expect(item.minCreditLimit).toBeGreaterThan(0);
      }

      if (item.baseValue === 0) {
        // Pure-perk items must grant a perk
        expect(item.perk).toBeDefined();
      }

      if (item.perk) {
        expect(ALL_PERK_KINDS).toContain(item.perk.kind);
        expect(Number.isFinite(item.perk.amount)).toBe(true);
        expect(item.perk.amount).toBeGreaterThan(0);
        expect(item.perk.label.length).toBeGreaterThan(0);
        itemPerkKinds.add(item.perk.kind);
      }
    }

    // All required perk kinds exist in trolley items
    expect(itemPerkKinds.has('sell_power')).toBe(true);
    expect(
      itemPerkKinds.has('credit_limit_flat') ||
        itemPerkKinds.has('credit_limit_pct'),
    ).toBe(true);
    expect(itemPerkKinds.has('credit_limit_flat')).toBe(true);
    expect(itemPerkKinds.has('credit_limit_pct')).toBe(true);
    expect(itemPerkKinds.has('luck')).toBe(true);
    expect(itemPerkKinds.has('auto_flipper')).toBe(true);
    expect(itemPerkKinds.has('cs_multiplier')).toBe(true);
    expect(itemPerkKinds.has('flip_multiplier')).toBe(true);
    expect(itemPerkKinds.has('cashback_bonus')).toBe(true);

    // Every credit card tier has at least 2 dedicated affordable items in its scale band
    for (const card of CREDIT_CARDS) {
      const bandItems = TROLLEY_ITEMS.filter(
        (item) =>
          item.minCreditScore <= card.requiredCreditScore &&
          (item.minCreditLimit === undefined ||
            item.minCreditLimit <= card.creditLimit) &&
          item.cost >= card.creditLimit * 0.02 &&
          item.cost <= card.creditLimit * 0.65,
      );
      expect(
        bandItems.length,
        `Card ${card.id} ($${card.creditLimit}) should have >= 2 scale-matched trolley items`,
      ).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('UPGRADES catalog', () => {
  it('defines at least 8 valid leveled upgrades covering all perk categories', () => {
    expect(UPGRADES.length).toBeGreaterThanOrEqual(8);

    const upgradePerkKinds = new Set<PerkKind>();

    for (const upgrade of UPGRADES) {
      expect(upgrade.name.length).toBeGreaterThan(0);
      expect(upgrade.description.length).toBeGreaterThan(0);
      expect(Number.isFinite(upgrade.baseCost)).toBe(true);
      expect(upgrade.baseCost).toBeGreaterThan(0);
      expect(Number.isFinite(upgrade.costScaling)).toBe(true);
      expect(upgrade.costScaling).toBeGreaterThan(1);
      expect(Number.isInteger(upgrade.maxLevel)).toBe(true);
      expect(upgrade.maxLevel).toBeGreaterThanOrEqual(1);

      const maxLevelCost = getUpgradeCost(upgrade, upgrade.maxLevel - 1);
      expect(Number.isFinite(maxLevelCost)).toBe(true);
      expect(maxLevelCost).toBeGreaterThan(0);

      if (upgrade.requiredCreditScore !== undefined) {
        expect(upgrade.requiredCreditScore).toBeGreaterThanOrEqual(
          CREDIT_SCORE_MIN,
        );
        expect(upgrade.requiredCreditScore).toBeLessThanOrEqual(
          CREDIT_SCORE_MAX,
        );
      }

      expect(ALL_PERK_KINDS).toContain(upgrade.effect.kind);
      expect(Number.isFinite(upgrade.effect.amount)).toBe(true);
      expect(upgrade.effect.amount).toBeGreaterThan(0);
      expect(upgrade.effect.label.length).toBeGreaterThan(0);
      upgradePerkKinds.add(upgrade.effect.kind);
    }

    expect(upgradePerkKinds.has('sell_power')).toBe(true);
    expect(
      upgradePerkKinds.has('credit_limit_flat') ||
        upgradePerkKinds.has('credit_limit_pct'),
    ).toBe(true);
    expect(upgradePerkKinds.has('credit_limit_flat')).toBe(true);
    expect(upgradePerkKinds.has('credit_limit_pct')).toBe(true);
    expect(upgradePerkKinds.has('luck')).toBe(true);
    expect(upgradePerkKinds.has('auto_flipper')).toBe(true);
    expect(upgradePerkKinds.has('cs_multiplier')).toBe(true);
    expect(upgradePerkKinds.has('flip_multiplier')).toBe(true);
    expect(upgradePerkKinds.has('cashback_bonus')).toBe(true);
  });
});

describe('SHAMSHACK_CATALOG simulation integration', () => {
  it('runs createInitialState(42, SHAMSHACK_CATALOG) + 60s of tickGame with finite, valid state', () => {
    let state = createInitialState(42, SHAMSHACK_CATALOG);
    expect(state.cards[0].id).toBe('shamshack-credit-builder');
    expect(state.cards[0].creditLimit).toBe(100);
    expect(state.trolley.length).toBeGreaterThan(0);

    // Tick for 60 simulated seconds (240 ticks of 0.25s)
    for (let i = 0; i < 240; i += 1) {
      state = tickGame(state, 0.25, SHAMSHACK_CATALOG);
    }

    const stats = computeStats(state);
    expect(state.status).toBe('running');
    expect(state.elapsedSeconds).toBeCloseTo(60, 4);
    expect(Number.isFinite(state.cash)).toBe(true);
    expect(Number.isFinite(state.creditScore)).toBe(true);
    expect(state.creditScore).toBeGreaterThanOrEqual(CREDIT_SCORE_MIN);
    expect(state.creditScore).toBeLessThanOrEqual(CREDIT_SCORE_MAX);
    expect(Number.isFinite(stats.totalDebt)).toBe(true);
    expect(Number.isFinite(stats.totalCreditLimit)).toBe(true);
    expect(Number.isFinite(stats.utilization)).toBe(true);
    expect(Number.isFinite(stats.sellPower)).toBe(true);
    expect(Number.isFinite(stats.luck)).toBe(true);
    expect(Number.isFinite(stats.csMultiplier)).toBe(true);
    expect(Number.isFinite(stats.autoFlipRate)).toBe(true);
    expect(state.trolley.length).toBeGreaterThan(0);
    expect(state.nextInstanceSeq).toBeGreaterThan(4);
  });

  it('supports unlocking Mythic Sovereign Credit, buying upgrades, and winning at $1T debt with CS >= 670', () => {
    let state = createInitialState(77, SHAMSHACK_CATALOG);
    state = { ...state, creditScore: 800, cash: 5_000_000 };

    // Unlock Sovereign card and switch to it
    state = unlockCard(state, 'mythic-sovereign-credit', SHAMSHACK_CATALOG);
    state = setActiveCard(state, 'mythic-sovereign-credit');
    expect(state.activeCardId).toBe('mythic-sovereign-credit');

    // Buy a percentage credit limit upgrade from catalog
    state = buyUpgrade(state, 'sovereign-credit-lobbyist', SHAMSHACK_CATALOG);
    expect(state.upgradeLevels['sovereign-credit-lobbyist']).toBe(1);

    // Put 4 Sovereign Debt Tranches ($280B each = $1.12T) on the trolley and buy them
    const sovTranche = TROLLEY_ITEMS.find(
      (i) => i.id === 'sovereign-debt-tranche',
    )!;
    expect(sovTranche).toBeDefined();

    state = {
      ...state,
      trolley: [0, 1, 2, 3].map((idx) => ({
        instanceId: `sov-${idx}`,
        templateId: sovTranche.id,
        name: sovTranche.name,
        shortLabel: sovTranche.shortLabel,
        rarity: sovTranche.rarity,
        cost: sovTranche.cost,
        resaleRatio: sovTranche.resaleRatio,
        baseValue: sovTranche.baseValue,
        iconId: sovTranche.iconId,
        x: 100 + idx * 80,
        speed: 32,
      })),
    };

    for (let idx = 0; idx < 4; idx += 1) {
      state = buyTrolleyItem(state, `sov-${idx}`);
    }

    const stats = computeStats(state);
    expect(stats.totalDebt).toBeGreaterThanOrEqual(WIN_DEBT_TARGET);
    expect(stats.creditScore).toBeGreaterThanOrEqual(MIN_WIN_CREDIT_SCORE);
    expect(state.status).toBe('won');
  });
});
