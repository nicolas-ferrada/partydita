// What every part of the game's screen uses, handed down from the game's root: its texts and
// game-kit's, the server's clock, who's who, the way to ask the room for something, Back for a
// layer of its own, and the sound of what the player presses.
import type {
	GameSeat,
	GameTranslate,
	KitTranslate,
	ServerClock,
	Sounds,
} from '@partydita/game-kit';
import type { Action } from '@partydita/protocol';
import type { AskKind } from './asks';
import type { en } from './texts/en';

export interface Play {
	readonly t: GameTranslate<typeof en>;
	/** game-kit's texts, for its pieces, such as the header. */
	readonly kit: KitTranslate;
	/** The server's clock, which every countdown runs on. */
	readonly clock: ServerClock;
	/** The player's own id. */
	readonly you: string;
	/** The seat of one who plays, by id, or undefined for one who left or the audience's seat. */
	seatOf(id: string): GameSeat | undefined;
	/** Who `id` is, by name: one who left and the audience's seat included. */
	nameOf(id: string): string;
	/** Who `id` is, as a list of players says it: "(you)" for the player, and that one is away. */
	labelOf(id: string): string;
	/**
	 * Asks the room for one of the game's actions, on the step on screen. Nothing goes while the
	 * room opens again.
	 */
	send(kind: AskKind, action: Action<string>): void;
	/** Takes Back while a layer of the screen's own shows, such as a question. */
	claimBack(onBack: () => void): () => void;
	/** Plays an effect for what the player presses, such as a letter. */
	readonly sound: Sounds;
}
