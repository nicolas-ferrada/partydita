// What every part of the game's screen uses, handed down from the game's root: its texts and
// game-kit's, the server's clock, who's who, the way to ask the room for something, a vote from the
// audience and the one kept as theirs, and Back for a layer of its own.
import type {
	GameSeat,
	GameTranslate,
	KitTranslate,
	Names,
	ServerClock,
} from '@partydita/game-kit';
import type { Action } from '@partydita/protocol';
import type { AskKind } from './asks';
import type { en } from './texts/en';
import type { Vote } from './vote';

export interface Play extends Names {
	readonly t: GameTranslate<typeof en>;
	/** game-kit's texts, for its pieces, such as the header. */
	readonly kit: KitTranslate;
	/** The server's clock, which every countdown runs on. */
	readonly clock: ServerClock;
	/** The player's own id: the audience's seat's, where they're in the audience. */
	readonly you: string;
	/** The seat of one who plays, by id, or undefined for one who left or the audience's seat. */
	seatOf(id: string): GameSeat | undefined;
	/**
	 * Asks the room for one of the game's actions, on the step on screen, but the report. Nothing
	 * goes while the room opens again.
	 */
	send(kind: AskKind, action: Action<string>): void;
	/**
	 * From the audience, sends `action`, the answer `sent`, as a vote, which the screen keeps as
	 * theirs at once, and the one before it again where the room refuses it. Nothing goes while the
	 * room opens again.
	 */
	vote(sent: Vote, action: Action<string>): void;
	/** The option the screen keeps as the audience member's vote on the question `index`, or null. */
	votedOn(index: number): number | null;
	/** Takes Back while a layer of the screen's own shows, such as a question. */
	claimBack(onBack: () => void): () => void;
}
