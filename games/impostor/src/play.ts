// What every part of the game's screen uses, handed down from the game's root: its texts and
// game-kit's, the server's clock, who's who, the way to ask the room for something, Back for a
// layer of its own or its field, the sound of what the player does, and what it keeps on the device,
// the audience's vote included.
import type {
	ActionOutcome,
	ActOptions,
	BackClaim,
	GameMemory,
	GameSeat,
	GameTranslate,
	KeptVote,
	KitTranslate,
	Names,
	ServerClock,
	Sounds,
	Timers,
} from '@partydita/game-kit';
import type { Action } from '@partydita/protocol';
import type { AskKind } from './asks';
import type { en } from './texts/en';

export interface Play extends Names {
	readonly t: GameTranslate<typeof en>;
	/** game-kit's texts, for its pieces, such as the header. */
	readonly kit: KitTranslate;
	/** The server's clock, which every countdown and the clue's draft run on. */
	readonly clock: ServerClock;
	readonly timers: Timers;
	/** The player's own id. */
	readonly you: string;
	/** The player is in the room's audience, playing as its seat. */
	readonly inAudience: boolean;
	/** Who plays, in the room's order. */
	readonly seats: readonly GameSeat[];
	/** The seat of one who plays, by id, or undefined for one who left or the audience's seat. */
	seatOf(id: string): GameSeat | undefined;
	/**
	 * Asks the room for one of the game's actions, on the step on screen. Nothing goes while the
	 * room opens again.
	 */
	send(kind: AskKind, action: Action<string>): void;
	/** Sends an action whose outcome the screen doesn't follow, as a clue's draft. */
	act(action: Action<string>, options: ActOptions): Promise<ActionOutcome>;
	/**
	 * Takes Back while a layer of the screen's own shows, such as a question, or while the clue's
	 * field has the focus, as `claim` says (`BackClaim`).
	 */
	claimBack(onBack: () => void, claim?: BackClaim): () => void;
	/** Plays an effect for what the player does, such as casting a vote. */
	readonly sound: Sounds;
	/** What the game keeps on this device, such as the tips the player has seen. */
	readonly memory: GameMemory;
	/** The vote someone in the audience sent on the ballot on screen, which the device keeps. */
	readonly kept: KeptVote;
}
