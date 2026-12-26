import {
  SAVE_SCHEMA_VERSION,
  type GameState,
  type SavePayload,
} from '../engine/types';

export const SAVE_STORAGE_KEY = 'shamshack_save_v4';
export const TUTORIAL_STORAGE_KEY = 'shamshack_tutorial_v1';

interface TutorialPreferencePayload {
  tutorialCompleted: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    try {
      return globalThis.localStorage;
    } catch {
      return null;
    }
  }
  return null;
}

export function isValidGameState(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<GameState>;
  return (
    typeof candidate.version === 'number' &&
    typeof candidate.seed === 'number' &&
    typeof candidate.rngState === 'number' &&
    (candidate.status === 'running' ||
      candidate.status === 'won' ||
      candidate.status === 'lost') &&
    (candidate.bankruptReason === null ||
      typeof candidate.bankruptReason === 'string') &&
    typeof candidate.cash === 'number' &&
    typeof candidate.creditScore === 'number' &&
    typeof candidate.baseSellPower === 'number' &&
    typeof candidate.elapsedSeconds === 'number' &&
    typeof candidate.billingCycleNumber === 'number' &&
    Number.isFinite(candidate.billingCycleNumber) &&
    candidate.billingCycleNumber >= 1 &&
    typeof candidate.billingCycleElapsed === 'number' &&
    Number.isFinite(candidate.billingCycleElapsed) &&
    candidate.billingCycleElapsed >= 0 &&
    (candidate.lastStatementSummary === null ||
      (typeof candidate.lastStatementSummary === 'object' &&
        candidate.lastStatementSummary !== null &&
        !Array.isArray(candidate.lastStatementSummary))) &&
    typeof candidate.peakDebt === 'number' &&
    typeof candidate.activeCardId === 'string' &&
    Array.isArray(candidate.cards) &&
    candidate.cards.every(
      (c) =>
        typeof c === 'object' &&
        c !== null &&
        typeof c.baseMinPayment === 'number' &&
        typeof c.cycleFee === 'number' &&
        typeof c.lateFee === 'number' &&
        typeof c.autopayMin === 'boolean' &&
        typeof c.paidThisCycle === 'number',
    ) &&
    Array.isArray(candidate.trolley) &&
    candidate.trolley.every(
      (t) =>
        typeof t === 'object' &&
        t !== null &&
        typeof t.resaleRatio === 'number' &&
        Number.isFinite(t.resaleRatio),
    ) &&
    typeof candidate.trolleySpawnCooldown === 'number' &&
    Array.isArray(candidate.inventory) &&
    candidate.inventory.every(
      (i) =>
        typeof i === 'object' &&
        i !== null &&
        typeof i.resaleRatio === 'number' &&
        Number.isFinite(i.resaleRatio),
    ) &&
    typeof candidate.maxInventory === 'number' &&
    typeof candidate.autoFlipCooldown === 'number' &&
    Array.isArray(candidate.perks) &&
    candidate.upgradeLevels !== null &&
    typeof candidate.upgradeLevels === 'object' &&
    !Array.isArray(candidate.upgradeLevels) &&
    typeof candidate.totalItemsFlipped === 'number' &&
    typeof candidate.totalPaidOff === 'number' &&
    typeof candidate.nextInstanceSeq === 'number' &&
    Array.isArray(candidate.log)
  );
}

export function saveGame(
  state: GameState,
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) {
    return false;
  }

  const payload: SavePayload = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    state,
  };

  try {
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(
  storage: StorageLike | null = getDefaultStorage(),
): GameState | null {
  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<SavePayload>;
    if (
      parsed.schemaVersion !== SAVE_SCHEMA_VERSION ||
      !isValidGameState(parsed.state)
    ) {
      return null;
    }
    return parsed.state;
  } catch {
    return null;
  }
}

export function clearSave(
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage quota / security errors during cleanup
  }
}

export function hasSave(
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  return loadGame(storage) !== null;
}

export function loadTutorialCompleted(
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) {
    return false;
  }
  try {
    const raw = storage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) {
      return false;
    }
    const parsed = JSON.parse(raw) as Partial<TutorialPreferencePayload>;
    return parsed.tutorialCompleted === true;
  } catch {
    return false;
  }
}

export function saveTutorialCompleted(
  tutorialCompleted: boolean,
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) {
    return false;
  }
  const payload: TutorialPreferencePayload = {
    tutorialCompleted: Boolean(tutorialCompleted),
  };
  try {
    storage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}
