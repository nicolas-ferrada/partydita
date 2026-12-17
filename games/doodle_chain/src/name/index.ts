// Garabato en cadena's name in every language the app ships, apart from the rest of the game, so
// that the app says which game runs, or ran, without loading the game for it.
import type { GameName } from '@partydita/game-kit';
import { en } from './en';
import { es } from './es';
import { pt } from './pt';

export const name: GameName = { en, es, pt };
