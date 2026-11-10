// The sheet someone in the room's audience writes, kept on their device for its round: the room
// keeps no private view of it that would bring it back, so a reload finds it here, and it goes as
// the round's writing ends. One sheet at a time, the latest. A round is told from any other by its
// number and when its typing opened, so that the same round of the next game, or of a Zapping's
// next round, never finds it. Nothing it keeps is ever logged.
import type { GameMemory } from '@partydita/game-kit';
import type { Answers } from './sheet';

/** The memory's key for the sheet. */
const KEY = 'audienceSheet';

/** What tells a round's writing from any other's. */
export interface WritingRound {
	readonly round: number;
	/** When its typing opened, on the server's clock. */
	readonly inputOpensAt: number;
}

export interface KeptSheets {
	/** The answers kept for `round`, by category id, or null where none are. */
	of(round: WritingRound): Answers | null;
	/** Keeps `answers` as the sheet of `round`, in place of any sheet kept before. */
	keep(round: WritingRound, answers: Answers): void;
	/** Forgets the sheet kept, if any. */
	forget(): void;
}

/** What the memory holds. */
interface Kept {
	readonly round: number;
	readonly opens: number;
	readonly answers: Answers;
}

const isAnswers = (value: unknown): value is Answers =>
	typeof value === 'object' &&
	value !== null &&
	!Array.isArray(value) &&
	Object.values(value).every((text) => typeof text === 'string');

/** What the memory holds, or null for nothing, or anything off its shape. */
function read(stored: string | undefined): Kept | null {
	if (stored === undefined || stored === '') return null;
	try {
		const kept: unknown = JSON.parse(stored);
		if (typeof kept !== 'object' || kept === null) return null;
		const { round, opens, answers } = kept as Record<string, unknown>;
		if (typeof round !== 'number' || typeof opens !== 'number' || !isAnswers(answers)) return null;
		return { round, opens, answers };
	} catch {
		return null;
	}
}

/** The audience's sheet, kept in the game's `memory`. */
export function keptSheets(memory: GameMemory): KeptSheets {
	return {
		of({ round, inputOpensAt }) {
			const kept = read(memory.get(KEY));
			return kept !== null && kept.round === round && kept.opens === inputOpensAt
				? kept.answers
				: null;
		},
		keep({ round, inputOpensAt }, answers) {
			const stored = JSON.stringify({ round, opens: inputOpensAt, answers } satisfies Kept);
			if (memory.get(KEY) !== stored) memory.set(KEY, stored);
		},
		forget() {
			const stored = memory.get(KEY);
			if (stored !== undefined && stored !== '') memory.set(KEY, '');
		},
	};
}
