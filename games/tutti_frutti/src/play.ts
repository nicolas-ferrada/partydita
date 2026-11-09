// What every part of the game's screen uses, handed down from the game's root: its texts and
// game-kit's, the server's clock and timers, who's who, how points read, the way to ask the room for
// something, Back for a layer of its own, the screen's height while it needs it, and the frame's
// foot for a bar of its own.
import type {
	ActionOutcome,
	AskOptions,
	GameSeat,
	GameTranslate,
	KitTranslate,
	PointsFormat,
	ServerClock,
	Timers,
} from '@partydita/game-kit';
import type { Action } from '@partydita/protocol';
import type { Snippet } from 'svelte';
import type { AskKind } from './asks';
import type { en } from './texts/en';

export interface Play {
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
	/** Who `id` is, by name: one who left and the audience's seat included. */
	nameOf(id: string): string;
	/** Who `id` is, as a list of players says it: "(you)" for the player, and that one is away. */
	labelOf(id: string): string;
	/** Points as the production client words them: "12 pts". */
	readonly points: PointsFormat;
	/**
	 * Asks the room for one of the game's actions, on the step on screen, which the screen says how
	 * it went of. Nothing goes while the room opens again.
	 */
	send(kind: AskKind, action: Action<string>, options?: AskOptions): void;
	/** Sends an action whose outcome the screen follows itself, as the answers' save, without the step. */
	act(action: Action<string>): Promise<ActionOutcome>;
	/** Takes Back while a layer of the screen's own shows, such as a question. */
	claimBack(onBack: () => void): () => void;
	/** Says the screen needs the height for now, as while the player writes. Returns the let-go. */
	claimHeight(): () => void;
	/**
	 * Puts `bar` at the frame's foot, under the phase and out of what scrolls, as STOP!'s, until the
	 * function it returns takes it away.
	 */
	pinFoot(bar: Snippet): () => void;
}
