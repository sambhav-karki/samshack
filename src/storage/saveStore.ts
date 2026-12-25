import {
  SAVE_SCHEMA_VERSION,
  type GameState,
  type SavePayload,
} from '../engine/types';

export const SAVE_STORAGE_KEY = 'shamshack_save_v1';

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

function isValidGameState(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<GameState>;
  return (
    typeof candidate.version === 'number' &&
    typeof candidate.seed === 'number' &&
    typeof candidate.rngState === 'number' &&
    typeof candidate.cash === 'number' &&
    typeof candidate.creditScore === 'number' &&
    typeof candidate.elapsedSeconds === 'number' &&
    Array.isArray(candidate.cards) &&
    Array.isArray(candidate.mailers) &&
    Array.isArray(candidate.machines)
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
