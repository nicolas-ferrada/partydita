// The word categories' names in Portuguese, Brazilian: exactly the English keys. Until they are
// translated, each is the English one.
import type { GameTranslation } from '../texts';
import { en } from './en';

export const pt: GameTranslation<typeof en> = { ...en };
