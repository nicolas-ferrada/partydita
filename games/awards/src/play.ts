// What every phase of the ceremony's screen uses, handed down from the game's root: its texts and
// game-kit's, and the server's clock.
import type { GameTranslate, KitTranslate, ServerClock } from '@partydita/game-kit';
import type { en } from './texts/en';

export interface Play {
	readonly t: GameTranslate<typeof en>;
	/** game-kit's texts, for its pieces. */
	readonly kit: KitTranslate;
	/** The server's clock, which every time on screen runs on. */
	readonly clock: ServerClock;
}
