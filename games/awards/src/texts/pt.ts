// The night's awards' Portuguese texts, Brazilian: exactly the English keys. Until they are
// translated, each is the English one.
import type { GameTranslation } from '@partydita/game-kit';
import { en } from './en';

export const pt: GameTranslation<typeof en> = { ...en };
