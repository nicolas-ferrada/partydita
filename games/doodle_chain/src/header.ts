// What Garabato en cadena's header says over each phase: the phase's title; in a turn, which turn of
// how many, and its timer, which counts down to the turn's clock, rather than to the phase's
// deadline a moment later, and follows it as it comes forward; in the reveal, which album of how
// many, with no timer, since the host may hurry it; and on the podium, its timer. A round of the
// Zapping counts only the turns someone plays, since its first, the deck's phrase, is nobody's, and
// its reveal shows each album as one card around its drawing.
import type { DoodleChainGame, DoodleChainPhase } from '@partydita/protocol';

/** Under how many seconds left a turn's timer turns urgent. */
export const TURN_URGENT_SECONDS = 10;

export interface HeaderOf {
	/** The phase's title, by its text's key. */
	readonly title: `phase.${DoodleChainPhase}` | 'zapping.reveal';
	/** Which turn or album of how many, by its text's key, or null for none. */
	readonly count: {
		readonly key: 'count.turn' | 'count.album' | 'count.drawing';
		readonly n: number;
		readonly total: number;
	} | null;
	/** When the timer reaches 0, on the server's clock, or null for no timer. */
	readonly deadline: number | null;
	/** Under how many seconds left the timer turns urgent: 0 for never. */
	readonly urgentUnder: number;
}

/** The header over `game`, whose phase closes at `deadline` on the server's clock. */
export function headerOf(game: DoodleChainGame, deadline: number | null): HeaderOf {
	const title = `phase.${game.phase}` as const;
	switch (game.phase) {
		case 'write':
		case 'draw':
		case 'describe': {
			const { view } = game;
			// A round of the Zapping starts at turn 1: turn 0 is the deck's.
			const first = view.zapping ? 1 : 0;
			return {
				title,
				count: { key: 'count.turn', n: view.turn - first + 1, total: view.turns - first },
				deadline: view.endsAt,
				urgentUnder: TURN_URGENT_SECONDS,
			};
		}
		case 'reveal': {
			const { view } = game;
			return {
				title: view.zapping ? 'zapping.reveal' : title,
				count: {
					key: view.zapping ? 'count.drawing' : 'count.album',
					n: view.reveal.album + 1,
					total: view.seats.length,
				},
				deadline: null,
				urgentUnder: 0,
			};
		}
		case 'game_over':
			return { title, count: null, deadline, urgentUnder: 0 };
	}
}

/** What the phase comes in again on: the phase, the turn and the album on screen. */
export function enterOf({ phase, view }: DoodleChainGame): string {
	return `${phase}:${view.turn}:${view.reveal?.album ?? ''}`;
}
