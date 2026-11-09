// What every phase of the ceremony's screen uses, handed down from the game's root: its texts and
// game-kit's, the server's clock, who's who, the other games by name, and the host's way to ask the
// room.
import type {
	GameSeat,
	GameTranslate,
	KitTranslate,
	Names,
	OtherGames,
	ServerClock,
} from '@partydita/game-kit';
import type { Action } from '@partydita/protocol';
import type { AskKind } from './asks';
import type { en } from './texts/en';

export interface Play extends Names {
	readonly t: GameTranslate<typeof en>;
	/** game-kit's texts, for its pieces. */
	readonly kit: KitTranslate;
	/** The server's clock, which every time on screen runs on. */
	readonly clock: ServerClock;
	/** The seat of one at the table, by id, or undefined for one who left or the audience's seat. */
	seatOf(id: string): GameSeat | undefined;
	/** The other games by name, as the app gives them, for the game an award is about. */
	readonly games: OtherGames | undefined;
	/** Sends `action` on the step on screen, while the room is live. */
	send(kind: AskKind, action: Action<string>): void;
}
