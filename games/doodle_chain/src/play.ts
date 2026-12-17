// What every part of the game's screen uses, handed down from the game's root: its texts and
// game-kit's, the server's clock and timers, who's who, how points read, the way to ask the room for
// something, the drawings the room keeps, Back for a layer of its own or a field, and the sound of
// what the player presses.
import type {
	ActionOutcome,
	BackClaim,
	GameSeat,
	GameTranslate,
	KitTranslate,
	Names,
	PointsFormat,
	ServerClock,
	Sounds,
	Timers,
} from '@partydita/game-kit';
import type { Action } from '@partydita/protocol';
import type { AskKind } from './asks';
import type { Blobs } from './blobs';
import type { en } from './texts/en';

export interface Play extends Names {
	readonly t: GameTranslate<typeof en>;
	/** game-kit's texts, for its pieces, such as the header and the drawing tools. */
	readonly kit: KitTranslate;
	/** The server's clock, which every countdown, the turn's end and the reveal run on. */
	readonly clock: ServerClock;
	readonly timers: Timers;
	/** The player's own id. */
	readonly you: string;
	/** The seat of one who plays, by id, or undefined for one who left or the audience's seat. */
	seatOf(id: string): GameSeat | undefined;
	/** Points as the game words them: "12 pts". */
	readonly points: PointsFormat;
	/**
	 * Asks the room for one of the game's actions, which the screen says how it went of, and
	 * settles with how it went. Nothing goes while the room opens again: null.
	 */
	send(kind: AskKind, action: Action<string>): Promise<ActionOutcome | null>;
	/** Sends an action whose outcome the screen follows itself and never says, as a draft. */
	act(action: Action<string>): Promise<ActionOutcome>;
	/** The drawings the room keeps, by blob id. */
	readonly blobs: Blobs;
	/** Takes Back while a layer of the screen's own shows, or while its field has the focus. */
	claimBack(onBack: () => void, claim?: BackClaim): () => void;
	/** The game's sounds, for what the player presses. */
	readonly sound: Sounds;
}
