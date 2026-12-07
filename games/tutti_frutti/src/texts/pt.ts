// Tutti Frutti's Portuguese texts, Brazilian: exactly the English texts' keys, each with the same
// parameters. Until they are translated, each is the English one, the deck's categories the deck's.
import type { GameTranslation } from '@partydita/game-kit';
import { pt as deck } from '../deck/pt';
import { en } from './en';

export const pt: GameTranslation<typeof en> = { ...en, ...deck };
