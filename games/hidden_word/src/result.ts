// What a word's result counts on screen, as the production client does: where each player stood
// before the word, which the ranking slides from. The server counts every point; this only reads
// what it sent.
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
