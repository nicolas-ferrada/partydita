// What every part of the game's screen uses, handed down from the game's root: its texts and
// game-kit's, the server's clock and timers, who's who, how points read, the way to ask the room for
// something, Back for a layer of its own, the screen's height while it needs it, and what the game
// keeps on this device.
import type {
	ActionOutcome,
	GameMemory,
	GameSeat,
	GameTranslate,
	KitTranslate,
	Names,
	PointsFormat,
	ServerClock,
	Timers,
} from '@partydita/game-kit';
import type { Action } from '@partydita/protocol';
import type { AskKind } from './asks';
import type { en } from './texts/en';

export interface Play extends Names {
	readonly t: GameTranslate<typeof en>;
	/** game-kit's texts, for its pieces, such as the header. */
	readonly kit: KitTranslate;
	/** The server's clock, which every countdown and the writing's end run on. */
	readonly clock: ServerClock;
	readonly timers: Timers;
	/** The player's own id. */
	readonly you: string;
	/** The seat of one who plays, by id, or undefined for one who left or the audience's seat. */
	seatOf(id: string): GameSeat | undefined;
	/** Points as the production client words them: "12 pts". */
	readonly points: PointsFormat;
	/**
	 * Asks the room for one of the game's actions, on the step on screen, which the screen says how
	 * it went of, and settles with how it went. Nothing goes while the room opens again: null.
	 */
	send(kind: AskKind, action: Action<string>): Promise<ActionOutcome | null>;
	/**
	 * Sends an action, on the step on screen, whose outcome the screen follows itself and never says,
	 * as the but's draft.
	 */
	act(action: Action<string>): Promise<ActionOutcome>;
	/** Takes Back while a layer of the screen's own shows, such as a question. */
	claimBack(onBack: () => void): () => void;
	/** Says the screen needs the height for now, as while the player writes. Returns the let-go. */
	claimHeight(): () => void;
	/** What the game keeps on this device, such as the tips the player has seen. */
	readonly memory: GameMemory;
}
