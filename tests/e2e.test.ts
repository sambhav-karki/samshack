import { describe, expect, it } from 'vitest';
import { SHAMSHACK_CATALOG } from '../src/data';
import {
  BILLING_CYCLE_SECONDS,
  buyTrolleyItem,
  buyUpgrade,
  computeInflationMultiplier,
  computeStats,
  createInitialState,
  getCardMinimumPayment,
  getItemFlipCash,
  MIN_WIN_CREDIT_SCORE,
  payCard,
  sellAllFlipItems,
  sellFlipItem,
  setActiveCard,
  tickGame,
  toggleCardAutopay,
  unlockCard,
  WIN_DEBT_TARGET,
  type GameState,
} from '../src/engine';
import {
  clearSave,
  hasSave,
  loadGame,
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

function advanceRun(state: GameState, seconds: number, step = 0.25): GameState {
  let current = state;
  let remaining = seconds;
  while (remaining > 1e-9) {
    const dt = Math.min(step, remaining);
    current = tickGame(current, dt, SHAMSHACK_CATALOG);
    remaining -= dt;
  }
  return current;
}

describe('End-to-End Gameplay Loop (SHAMSHACK_CATALOG)', () => {
  it('completes the core player loop: start -> trolley buy -> flip -> sweetspot pay -> CS climb -> unlock card -> upgrade -> save/load', () => {
    const storage = createMemoryStorage();

    // 1. Fresh run starting invariants
    let state = createInitialState(202604, SHAMSHACK_CATALOG);
    const startStats = computeStats(state);

    expect(state.status).toBe('running');
    expect(startStats.creditScore).toBe(300);
    expect(startStats.cash).toBe(25);
    expect(startStats.sellPower).toBe(1.0);
    expect(startStats.effectiveFlipMultiplier).toBe(1.0);
    expect(state.cards).toHaveLength(1);
    expect(state.cards[0].id).toBe('shamshack-credit-builder');
    expect(state.cards[0].name).toBe('ShamShack Credit Builder');
    expect(state.cards[0].creditLimit).toBe(100);
    expect(state.cards[0].balance).toBe(0);
    expect(state.trolley.length).toBeGreaterThan(0);

    // 2. Tick trolley forward, verify scrolling, and buy flippable item(s) on credit
    const initialFirstX = state.trolley[0].x;
    state = advanceRun(state, 1.0);
    expect(state.trolley[0].x).toBeLessThan(initialFirstX);

    // Tick until at least one affordable flippable item (cost >= 15 so util > 14% for sweetspot test) is on track,
    // or buy multiple affordable flippable items so total debt exceeds 14% ($14) of $100 limit
    let purchasedItem = null;
    for (let attempt = 0; attempt < 40 && !purchasedItem; attempt += 1) {
      const candidate = state.trolley.find(
        (item) =>
          item.resaleRatio > 0 &&
          item.resaleRatio <= 0.6 &&
          item.cost <= state.cards[0].creditLimit - state.cards[0].balance,
      );
      if (candidate) {
        const cashBeforeBuy = state.cash;
        const debtBeforeBuy = computeStats(state).totalDebt;
        state = buyTrolleyItem(state, candidate.instanceId);
        purchasedItem = candidate;

        const afterBuyStats = computeStats(state);
        expect(afterBuyStats.totalDebt).toBeGreaterThan(debtBeforeBuy);
        expect(afterBuyStats.utilization).toBeGreaterThan(0);
        expect(state.inventory.some((i) => i.instanceId === candidate.instanceId)).toBe(true);
        // 1% cashback on starter card
        const expectedCashback = Math.round(candidate.cost * state.cards[0].cashbackRate * 100) / 100;
        expect(state.cash).toBeCloseTo(cashBeforeBuy + expectedCashback, 2);
      } else {
        state = advanceRun(state, 1.0);
      }
    }
    expect(purchasedItem).not.toBeNull();

    // 3. Flip the bought item -> assert exact payout = Math.round(buyPrice * resaleRatio * sellPower * perkFlipMultiplier)
    const itemToFlip = state.inventory[0];
    const preFlipStats = computeStats(state);
    const expectedExactPayout = Math.round(
      itemToFlip.costPaid *
        itemToFlip.resaleRatio *
        preFlipStats.sellPower *
        preFlipStats.perkFlipMultiplier,
    );
    expect(getItemFlipCash(itemToFlip, state)).toBe(expectedExactPayout);
    // At 1.0x Sell Power with depreciating default items, flip payout is below costPaid
    expect(expectedExactPayout).toBeLessThan(itemToFlip.costPaid);

    const cashBeforeFlip = state.cash;
    state = sellFlipItem(state, itemToFlip.instanceId);
    expect(state.cash).toBeCloseTo(cashBeforeFlip + expectedExactPayout, 2);
    expect(state.inventory).toHaveLength(0);
    expect(state.totalItemsFlipped).toBe(1);

    // Ensure debt > 14% ($14) and cash is plenty before exercising payCard('sweetspot')
    for (let guard = 0; guard < 60 && computeStats(state).utilization <= 0.14; guard += 1) {
      const active = state.cards[0];
      const nextFlip = state.trolley.find(
        (item) => item.baseValue > 0 && item.cost <= active.creditLimit - active.balance,
      );
      if (nextFlip) {
        state = buyTrolleyItem(state, nextFlip.instanceId);
        state = sellAllFlipItems(state);
      } else {
        state = advanceRun(state, 1.0);
      }
    }

    const prePayStats = computeStats(state);
    expect(prePayStats.utilization).toBeGreaterThan(0.14);

    // 4. Use payCard(..., 'sweetspot') -> assert utilization lands cleanly inside 1%-14% sweet spot
    state = payCard(state, state.activeCardId, 'sweetspot');
    const sweetStats = computeStats(state);
    expect(sweetStats.utilization).toBeGreaterThanOrEqual(0.01);
    expect(sweetStats.utilization).toBeLessThanOrEqual(0.14);
    expect(sweetStats.utilizationZone).toBe('sweetspot');
    expect(sweetStats.csRatePerSecond).toBe(0);
    expect(sweetStats.projectedBaseDelta).toBeGreaterThan(0);

    // 5. Verify CS does NOT change mid-cycle, then climbs on billing-cycle statement closes!
    const scoreBeforeCycle = computeStats(state).creditScore;
    const cycleBefore = state.billingCycleNumber;
    const remainingToClose = computeStats(state).billingCycleRemaining;
    if (remainingToClose > 0.5) {
      state = advanceRun(state, remainingToClose - 0.5, 0.25);
      expect(computeStats(state).creditScore).toBe(scoreBeforeCycle);
      expect(state.billingCycleNumber).toBe(cycleBefore);
    }

    // Advance past the statement close
    state = advanceRun(state, 1.0, 0.25);
    expect(state.billingCycleNumber).toBeGreaterThan(cycleBefore);
    expect(state.lastStatementSummary).not.toBeNull();
    expect(computeStats(state).creditScore).toBeGreaterThan(scoreBeforeCycle);

    // Stack Sell Power perks so depreciating catalog items flip for profit,
    // then climb across billing cycles (maintaining sweet-spot debt + autopay reserve) until CS >= 360
    state = {
      ...state,
      perks: [
        ...state.perks,
        {
          id: 'e2e-sell-power-build',
          name: 'Yard Sale Megaphone',
          kind: 'sell_power',
          amountPerStack: 0.5,
          count: 4, // +2.0x -> 3.0x Sell Power so 0.5 resale items flip at 1.5x cost!
        },
      ],
    };

    let guardCycles = 0;
    while (computeStats(state).creditScore < 360 && guardCycles < 35) {
      const active = state.cards.find((c) => c.id === state.activeCardId)!;

      // Buy & flip highest-profit items to fund autopay + upgrades while staying in sweet-spot
      const flippables = state.trolley
        .filter(
          (item) =>
            item.resaleRatio > 0 &&
            item.cost <= active.creditLimit - active.balance &&
            getItemFlipCash(item, state) > item.cost,
        )
        .sort(
          (a, b) =>
            getItemFlipCash(b, state) - b.cost - (getItemFlipCash(a, state) - a.cost),
        );

      if (
        (state.cash < 50 || computeStats(state).utilization < 0.08) &&
        flippables.length > 0
      ) {
        const chosen = flippables[0];
        state = buyTrolleyItem(state, chosen.instanceId);
        state = sellAllFlipItems(state);
      }

      // Invest in CS / limit upgrades while keeping a $20 autopay cash reserve
      if (
        state.cash >= 65 &&
        (state.upgradeLevels['bureau-dispute-auto-dialer'] ?? 0) < 3
      ) {
        state = buyUpgrade(
          state,
          'bureau-dispute-auto-dialer',
          SHAMSHACK_CATALOG,
        );
      }
      if (
        state.cash >= 60 &&
        (state.upgradeLevels['credit-limit-hotline'] ?? 0) < 3
      ) {
        state = buyUpgrade(state, 'credit-limit-hotline', SHAMSHACK_CATALOG);
      }

      // Pay down excess utilization while preserving at least $15 cash for autopay
      const prePay = computeStats(state);
      if (prePay.utilization > 0.14 && state.cash > 15) {
        const targetDebt = prePay.totalCreditLimit * 0.1;
        const needed = Math.max(0, prePay.totalDebt - targetDebt);
        const safePay = Math.min(needed, state.cash - 15);
        if (safePay >= 1) {
          state = payCard(state, state.activeCardId, 'custom', safePay);
        }
      }

      state = advanceRun(state, BILLING_CYCLE_SECONDS, 0.25);
      guardCycles += 1;
    }

    const postClimbStats = computeStats(state);
    expect(postClimbStats.creditScore).toBeGreaterThan(scoreBeforeCycle);
    expect(postClimbStats.creditScore).toBeGreaterThanOrEqual(360);

    // Unlock Corner Store Secured (CS 360, $500 limit)
    const limitBeforeUnlock = postClimbStats.totalCreditLimit;
    state = unlockCard(state, 'corner-store-secured', SHAMSHACK_CATALOG);
    expect(state.cards).toHaveLength(2);
    expect(state.cards.some((c) => c.id === 'corner-store-secured')).toBe(true);

    const postUnlockStats = computeStats(state);
    expect(postUnlockStats.totalCreditLimit).toBe(limitBeforeUnlock + 500);

    // Switch active card to the newly unlocked card
    state = setActiveCard(state, 'corner-store-secured');
    expect(state.activeCardId).toBe('corner-store-secured');

    // 6. Earn/verify cash and buy permanent upgrades (Sell Power + Auto-Flipper)
    // Make sure we have enough cash to buy 'side-hustle-pitch-deck' ($30) and 'garage-sale-intern' ($55)
    for (let guard = 0; guard < 80 && state.cash < 95; guard += 1) {
      const active = state.cards.find((c) => c.id === state.activeCardId)!;
      const buyable = state.trolley.find(
        (item) => item.baseValue > 0 && item.cost <= active.creditLimit - active.balance,
      );
      if (buyable) {
        state = buyTrolleyItem(state, buyable.instanceId);
        state = sellAllFlipItems(state);
      } else {
        state = advanceRun(state, 1.0);
      }
    }
    expect(state.cash).toBeGreaterThanOrEqual(85);

    const sellPowerBefore = computeStats(state).sellPower;
    state = buyUpgrade(state, 'side-hustle-pitch-deck', SHAMSHACK_CATALOG);
    expect(state.upgradeLevels['side-hustle-pitch-deck']).toBe(1);
    expect(computeStats(state).sellPower).toBeCloseTo(sellPowerBefore + 0.25, 6);

    const autoFlipBefore = computeStats(state).autoFlipRate;
    state = buyUpgrade(state, 'garage-sale-intern', SHAMSHACK_CATALOG);
    expect(state.upgradeLevels['garage-sale-intern']).toBe(1);
    expect(computeStats(state).autoFlipRate).toBeCloseTo(autoFlipBefore + 0.3, 6);

    // Verify upgraded Sell Power applies to Flip Tray payout and Auto-Flipper sells automatically
    const activeForAuto = state.cards.find((c) => c.id === state.activeCardId)!;
    let queuedForAuto = false;
    for (let guard = 0; guard < 40 && !queuedForAuto; guard += 1) {
      const candidate = state.trolley.find(
        (item) =>
          item.baseValue > 0 &&
          item.cost <= activeForAuto.creditLimit - activeForAuto.balance,
      );
      if (candidate) {
        const expectedUpgradedFlip = getItemFlipCash(candidate, state);
        const curStats = computeStats(state);
        expect(expectedUpgradedFlip).toBe(
          Math.round(
            candidate.cost *
              candidate.resaleRatio *
              curStats.sellPower *
              curStats.perkFlipMultiplier,
          ),
        );
        state = buyTrolleyItem(state, candidate.instanceId);
        queuedForAuto = true;
      } else {
        state = advanceRun(state, 1.0);
      }
    }
    expect(queuedForAuto).toBe(true);
    expect(state.inventory.length).toBeGreaterThan(0);

    const flippedBeforeAuto = state.totalItemsFlipped;
    state = advanceRun(state, 4.0);
    expect(state.totalItemsFlipped).toBeGreaterThan(flippedBeforeAuto);
    expect(state.inventory).toHaveLength(0);

    // 7. Verify saveGame / loadGame round-trip preserves exact run state
    expect(hasSave(storage)).toBe(false);
    expect(saveGame(state, storage)).toBe(true);
    expect(hasSave(storage)).toBe(true);

    const restored = loadGame(storage);
    expect(restored).not.toBeNull();
    expect(restored).toEqual(state);

    // Continuing ticks from restored state produces identical progression as original state
    const continuedOriginal = advanceRun(state, 2.0);
    const continuedRestored = advanceRun(restored!, 2.0);
    expect(continuedRestored).toEqual(continuedOriginal);

    clearSave(storage);
    expect(hasSave(storage)).toBe(false);
  });

  it('verifies Pay Card MIN & CUSTOM modes, utilization brackets, and $1T + >= 670 win gate end-to-end', () => {
    let state = createInitialState(777, SHAMSHACK_CATALOG);

    // Put $40 debt on the $100 starter card (40% utilization -> warning zone)
    state = {
      ...state,
      cash: 100,
      creditScore: 400,
      cards: [{ ...state.cards[0], balance: 40, apr: 0, billingCycleSeconds: 999 }],
    };
    const warningStats = computeStats(state);
    expect(warningStats.utilizationZone).toBe('warning');
    expect(warningStats.csRatePerSecond).toBe(0);
    expect(warningStats.projectedBaseDelta).toBeLessThan(0);

    // Tick 2s mid-cycle at 40% util -> CS unchanged!
    const afterMidCycle = advanceRun(state, 2.0);
    expect(afterMidCycle.creditScore).toBe(400);

    // Tick full 30s billing cycle at 40% util -> CS drops on statement close!
    const afterWarningCycle = advanceRun(state, BILLING_CYCLE_SECONDS);
    expect(afterWarningCycle.creditScore).toBeLessThan(400);

    // Pay MIN ($5 floor on 5% of $40) -> balance drops to $35
    const afterMin = payCard(state, state.activeCardId, 'min');
    expect(afterMin.cards[0].balance).toBe(35);
    expect(afterMin.cash).toBe(95);

    // Pay CUSTOM $35 -> balance drops to $0 (inactive zone)
    const afterCustom = payCard(afterMin, afterMin.activeCardId, 'custom', 35);
    expect(afterCustom.cards[0].balance).toBe(0);
    expect(computeStats(afterCustom).utilizationZone).toBe('inactive');
    expect(advanceRun(afterCustom, BILLING_CYCLE_SECONDS).creditScore).toBeLessThan(400);

    // End-game win gate: unlock Mythic Sovereign Credit ($2T limit) & expand limit via Sovereign Credit Lobbyist
    // so $1T debt sits in the healthy (< 30%) utilization zone without CS decay on tick.
    let endgame: GameState = {
      ...createInitialState(888, SHAMSHACK_CATALOG),
      creditScore: 800,
      cash: 100_000_000,
    };
    endgame = unlockCard(endgame, 'mythic-sovereign-credit', SHAMSHACK_CATALOG);
    endgame = setActiveCard(endgame, 'mythic-sovereign-credit');
    endgame = buyUpgrade(endgame, 'sovereign-credit-lobbyist', SHAMSHACK_CATALOG); // +35% -> $2.7T
    endgame = buyUpgrade(endgame, 'sovereign-credit-lobbyist', SHAMSHACK_CATALOG); // +35% -> $3.645T ($1T is ~27.4% healthy)
    expect(computeStats(endgame).totalCreditLimit).toBeGreaterThan(3_500_000_000_000);

    // $1T debt at CS 669 -> NOT won
    const notYetWon: GameState = {
      ...endgame,
      creditScore: MIN_WIN_CREDIT_SCORE - 1,
      cards: endgame.cards.map((c) =>
        c.id === 'mythic-sovereign-credit'
          ? { ...c, balance: WIN_DEBT_TARGET, apr: 0 }
          : c,
      ),
    };
    const stillRunning = tickGame(notYetWon, 0.1, SHAMSHACK_CATALOG);
    expect(stillRunning.creditScore).toBeLessThan(MIN_WIN_CREDIT_SCORE);
    expect(stillRunning.status).toBe('running');

    // $1T debt at CS 670 -> WON!
    const wonReady: GameState = {
      ...notYetWon,
      creditScore: MIN_WIN_CREDIT_SCORE,
    };
    const wonState = tickGame(wonReady, 0.1, SHAMSHACK_CATALOG);
    expect(wonState.status).toBe('won');
    expect(computeStats(wonState).totalDebt).toBeGreaterThanOrEqual(WIN_DEBT_TARGET);
    expect(computeStats(wonState).creditScore).toBeGreaterThanOrEqual(MIN_WIN_CREDIT_SCORE);
  });

  it('verifies SHAM-007..009 roguelike systems end-to-end: autopay toggle, cycle fee before util lock, 5-cycle inflation, and bankruptcy', () => {
    // 1. Per-card autopay toggle + cycle fee added before utilization lock + missed payment penalty
    let state = createInitialState(1010, SHAMSHACK_CATALOG);
    expect(state.cards[0].autopayMin).toBe(true);
    expect(state.cards[0].cycleFee).toBe(2);
    expect(getCardMinimumPayment({ ...state.cards[0], balance: 50 })).toBe(5);

    state = toggleCardAutopay(state, state.cards[0].id);
    expect(state.cards[0].autopayMin).toBe(false);

    // Carried balance ($10) with autopay OFF and $0 paid this cycle -> cycleFee ($2) + lateFee ($15) + -25 CS penalty
    state = {
      ...state,
      creditScore: 400,
      cash: 50,
      cards: [{ ...state.cards[0], balance: 10, apr: 0 }],
    };
    const afterMissedCycle = advanceRun(state, BILLING_CYCLE_SECONDS, 0.25);
    expect(afterMissedCycle.cards[0].balance).toBe(27); // 10 + 2 cycleFee + 15 lateFee
    expect(afterMissedCycle.lastStatementSummary?.cycleFeesCharged).toBe(2);
    expect(afterMissedCycle.lastStatementSummary?.missedPayments).toBe(1);
    expect(afterMissedCycle.lastStatementSummary?.lateFeesCharged).toBe(15);
    expect(afterMissedCycle.lastStatementSummary?.missedPaymentPenalty).toBe(25);
    expect(afterMissedCycle.creditScore).toBeLessThan(380);

    // 2. 5-Cycle inflation activates at Cycle 6 (1.2x) and scales newly spawned catalog items
    const cycle6Base: GameState = {
      ...createInitialState(1011, SHAMSHACK_CATALOG),
      billingCycleNumber: 6,
      trolley: [],
      trolleySpawnCooldown: 0.05,
    };
    expect(computeInflationMultiplier(6)).toBe(1.2);
    expect(computeStats(cycle6Base).inflationMultiplier).toBe(1.2);
    const afterInflSpawn = tickGame(cycle6Base, 0.1, SHAMSHACK_CATALOG);
    expect(afterInflSpawn.trolley).toHaveLength(1);
    const spawned = afterInflSpawn.trolley[0];
    const template = SHAMSHACK_CATALOG.items.find(
      (item) => item.id === spawned.templateId,
    )!;
    expect(spawned.cost).toBe(Math.max(1, Math.round(template.cost * 1.2)));

    // 3. Bankruptcy triggers status = 'lost' with bankruptReason when out of cash, maxed credit, and empty Flip Tray
    const bankruptReady: GameState = {
      ...createInitialState(1012, SHAMSHACK_CATALOG),
      cash: 0,
      inventory: [],
      cards: [{ ...createInitialState(1012, SHAMSHACK_CATALOG).cards[0], balance: 100, creditLimit: 100, apr: 0 }],
    };
    const lostState = tickGame(bankruptReady, 0.1, SHAMSHACK_CATALOG);
    expect(lostState.status).toBe('lost');
    expect(lostState.bankruptReason).toBeTruthy();
  });
});
