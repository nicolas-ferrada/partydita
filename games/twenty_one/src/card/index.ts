// 21's card, apart from the rest of the game, so that the table's choice draws its tile without
// loading the game: its line in every language the app ships, its color and its scene. Its tile is
// coral, the palette's nearest to the warm red its concept drew it in, which the palette has none of.
import type { GameCard } from '@partydita/game-kit/card';
import { line as en } from './en';
import { line as es } from './es';
import { scene } from './scene';

export const card: GameCard = { line: { en, es }, color: 'coral', scene };
