// The round's clue turns as the screen lists them, lap by lap: each one's player, and its clue, the
// one missed and why, the one on now, or one still to come. All of it read from the public view.
import type { ClueMiss, ImpostorView } from '@partydita/protocol';

export type ClueTurn = {
	/** In the round, from 0. */
	readonly turn: number;
	/** From 1. */
	readonly lap: number;
	readonly by: string;
} & (
	| { readonly state: 'given'; readonly text: string }
	| { readonly state: 'missed'; readonly why: ClueMiss | undefined }
	| { readonly state: 'now' | 'later' }
);

/**
 * The turns so far, and in `clues` the one on now (`now`, the view's turn) and those to come, by lap.
 * Out of `clues`, only those with a clue or a missed one. A lap with nothing to list is left out.
 */
export function clueTurns(
	view: Pick<ImpostorView, 'order' | 'laps' | 'clues'>,
	now: number | null,
): readonly (readonly ClueTurn[])[] {
	const seats = view.order.length;
	const laps: ClueTurn[][] = [];
	for (let turn = 0; turn < seats * view.laps; turn++) {
		const clue = view.clues.find((given) => given.turn === turn);
		const lap = clue?.lap ?? Math.floor(turn / seats) + 1;
		const by = clue?.by ?? view.order[turn % seats] ?? '';
		const listed: ClueTurn | undefined = clue
			? clue.text === null
				? { turn, lap, by, state: 'missed', why: clue.missed }
				: { turn, lap, by, state: 'given', text: clue.text }
			: now === null || turn < now
				? undefined
				: { turn, lap, by, state: turn === now ? 'now' : 'later' };
		if (listed) (laps[lap - 1] ??= []).push(listed);
	}
	return laps.filter((lap) => lap.length > 0);
}
