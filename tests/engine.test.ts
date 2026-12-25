import { describe, expect, it } from 'vitest';
import {
  formatCreditScore,
  formatCurrency,
  formatPercent,
  getCreditTier,
  isWinConditionMet,
} from '../src/engine/format';
import { hashSeed, SeededRng } from '../src/engine/rng';
import {
  DEFAULT_STARTING_CREDIT_SCORE,
  MIN_WIN_CREDIT_SCORE,
  SAVE_SCHEMA_VERSION,
  WIN_DEBT_TARGET,
  type GameState,
} from '../src/engine/types';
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

describe('format helpers and win condition', () => {
  it('formats compact and exact currencies cleanly', () => {
    expect(formatCurrency(250)).toBe('$250.00');
    expect(formatCurrency(1_500)).toBe('$1.50K');
    expect(formatCurrency(12_340_000)).toBe('$12.34M');
    expect(formatCurrency(1_000_000_000_000)).toBe('$1.00T');
    expect(formatCurrency(-42.5)).toBe('-$42.50');
    expect(formatCurrency(1_500, { compact: false })).toBe('$1,500.00');
  });

  it('formats percentages and credit score tiers', () => {
    expect(formatPercent(0.295)).toBe('29.5%');
    expect(formatCreditScore(200)).toBe('300');
    expect(formatCreditScore(900)).toBe('850');
    expect(getCreditTier(550)).toBe('Poor');
    expect(getCreditTier(669)).toBe('Fair');
    expect(getCreditTier(670)).toBe('Good');
    expect(getCreditTier(760)).toBe('Very Good');
    expect(getCreditTier(820)).toBe('Exceptional');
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

describe('saveStore', () => {
  it('round-trips a GameState and clears cleanly', () => {
    const storage = createMemoryStorage();
    const state: GameState = {
      version: SAVE_SCHEMA_VERSION,
      seed: 42,
      rngState: 42,
      status: 'running',
      cash: 100,
      creditScore: DEFAULT_STARTING_CREDIT_SCORE,
      elapsedSeconds: 12.5,
      peakDebt: 500,
      cards: [],
      mailers: [],
      machines: [],
      modifiers: [],
      upgrades: [],
      log: [],
    };

    expect(hasSave(storage)).toBe(false);
    expect(saveGame(state, storage)).toBe(true);
    expect(hasSave(storage)).toBe(true);
    expect(loadGame(storage)).toEqual(state);

    clearSave(storage);
    expect(hasSave(storage)).toBe(false);
    expect(loadGame(storage)).toBeNull();
  });
});
