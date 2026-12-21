// Garabato en cadena's line on the Zapping's wheel in every language the app ships, apart from the
// rest of the game, so that the wheel says how a round of it plays without loading the game for it.
import type { WheelLine } from '@partydita/game-kit';
import { line as en } from './en';
import { line as es } from './es';
import { line as pt } from './pt';

export const wheelLine: WheelLine = { en, es, pt };
