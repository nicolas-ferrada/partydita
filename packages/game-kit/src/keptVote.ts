// The vote someone in the room's audience sent on the question on screen, kept on their device until
// the screen moves on from it, as to its reveal: the room keeps each member's last vote with no view
// that would bring it back, so that a reload finds it here. One vote at a time, the latest, the same
// for every game, in game-kit's memory (`GameContext.kitMemory`). A question is told from any other
// by its game and the game's own key for it, which holds when it opened, so that the same question
// of another game, or of another room, never finds it. Nothing it keeps is ever logged.
import type { GameMemory } from './memory';

/** The memory's key for the vote. */
const KEY = 'audienceVote';

/** A vote's choice as the device keeps it: an option's index, or a player's id. */
export type KeptChoice = string | number;

/** The question a vote is on. */
export interface VoteQuestion {
	/** The game's id. */
	readonly game: string;
	/** The game's own key for it, which tells it from any other, as its index and when it opened. */
	readonly key: string;
}

export interface KeptVote {
	/** The choice kept as the vote on `question`, or null: none, or one on another question. */
	of(question: VoteQuestion): KeptChoice | null;
	/** Keeps `choice` as the vote on `question`, in place of any vote kept before; null forgets it. */
	keep(question: VoteQuestion, choice: KeptChoice | null): void;
	/** Forgets the vote kept unless it's on `question`: the screen moved on from it, or is on none. */
	follow(question: VoteQuestion | null): void;
}

/** What the memory holds. */
interface Kept extends VoteQuestion {
	readonly choice: KeptChoice;
}

const isChoice = (value: unknown): value is KeptChoice =>
	typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));

/** What the memory holds, or null for nothing, or anything off its shape. */
function read(stored: string | undefined): Kept | null {
	if (stored === undefined || stored === '') return null;
	try {
		const kept: unknown = JSON.parse(stored);
		if (typeof kept !== 'object' || kept === null) return null;
		const { game, key, choice } = kept as Record<string, unknown>;
		if (typeof game !== 'string' || typeof key !== 'string' || !isChoice(choice)) return null;
		return { game, key, choice };
	} catch {
		return null;
	}
}

const on = (kept: Kept | null, question: VoteQuestion): boolean =>
	kept !== null && kept.game === question.game && kept.key === question.key;

/** The audience's vote, kept in `memory`, game-kit's. */
export function keptVote(memory: GameMemory): KeptVote {
	const forget = (): void => {
		const stored = memory.get(KEY);
		if (stored !== undefined && stored !== '') memory.set(KEY, '');
	};
	return {
		of(question) {
			const kept = read(memory.get(KEY));
			return kept !== null && on(kept, question) ? kept.choice : null;
		},
		keep({ game, key }, choice) {
			if (choice === null) {
				forget();
				return;
			}
			const stored = JSON.stringify({ game, key, choice } satisfies Kept);
			if (memory.get(KEY) !== stored) memory.set(KEY, stored);
		},
		follow(question) {
			if (question === null || !on(read(memory.get(KEY)), question)) forget();
		},
	};
}
