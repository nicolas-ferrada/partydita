// The night's awards' card, apart from the rest of the game, so that the table's choice draws their
// tile without loading the game: their line in every language the app ships, their color and their
// scene. Their tile is lilac, the palette's nearest to the deep violet their concept drew them in,
// which the palette has none of.
import type { GameCard } from '@partydita/game-kit/card';
import { line as en } from './en';
import { line as es } from './es';
import { line as pt } from './pt';
import { scene } from './scene';

export const card: GameCard = { line: { en, es, pt }, color: 'lilac', scene };
