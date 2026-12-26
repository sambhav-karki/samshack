import type { GameCatalog } from '../engine/types';
import { CREDIT_CARDS } from './cards';
import { TROLLEY_ITEMS } from './items';
import { UPGRADES } from './upgrades';

export { CREDIT_CARDS } from './cards';
export { TROLLEY_ITEMS } from './items';
export { UPGRADES } from './upgrades';

export const SHAMSHACK_CATALOG: GameCatalog = {
  items: TROLLEY_ITEMS,
  cards: CREDIT_CARDS,
  upgrades: UPGRADES,
};
