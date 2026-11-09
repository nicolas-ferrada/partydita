// What a word's result counts on screen, as the production client does: where each player stood
// before the word, which the ranking slides from, and how many of those the result waits for are
// ready. The server counts every point and moves on by itself; this only reads what it sent and
// who's here.
import type { GameSeat } from '@partydita/game-kit';
import type { HiddenWordResult, HiddenWordView } from '@partydita/protocol';

/** Each player's total before the word: the server's total, less what the word gave them. */
export function totalsBefore(
	view: Pick<HiddenWordView, 'players' | 'scores'>,
	result: Pick<HiddenWordResult, 'points'>,
): Readonly<Record<string, number>> {
	return Object.fromEntries(
		view.players.map((id) => [id, (view.scores[id] ?? 0) - (result.points[id] ?? 0)]),
	);
}

/** "Ready · 2/4": of those the result waits for, how many said they're ready. */
export interface ReadyCount {
	readonly ready: number;
	readonly total: number;
}

/**
 * The result waits for the people at the table who are here, bots included, and moves on once
 * they're all ready. One who's away isn't waited for, ready or not. The audience's seat never says
 * it's ready, and has no seat at the table, so it counts in neither.
 */
export function readyOf(
	view: Pick<HiddenWordView, 'players' | 'ready'>,
	seatOf: (id: string) => GameSeat | undefined,
): ReadyCount {
	const here = view.players.filter((id) => {
		const seat = seatOf(id);
		return seat !== undefined && !seat.away;
	});
	return { ready: here.filter((id) => view.ready.includes(id)).length, total: here.length };
}
