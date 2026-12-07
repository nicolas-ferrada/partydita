// 21's card, apart from the rest of the game, so that the table's choice draws its tile without
// loading the game: its line in every language the app ships, its color and its scene. Its tile is
// the plaza's red, as its concept draws it.
import type { GameCard } from '@partydita/game-kit/card';
import { line as en } from './en';
import { line as es } from './es';
import { line as pt } from './pt';
import { scene } from './scene';

export const card: GameCard = { line: { en, es, pt }, color: 'red', scene };
