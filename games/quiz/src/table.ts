// The table's row, as Trivia reads it off its view: while a question is asked, who answered it,
// never what, with everyone's points; at its reveal, everyone by their points, most first, as the
// ranking under the reveal orders them, with what the question gave each. The server counts every
// point; this only reads and orders what it sent.
import { standingsOf, tableOf, type GameSeat, type Table } from '@partydita/game-kit';
import type { QuizPhaseViews } from '@partydita/protocol';

/** Who's who, as the screen knows it. */
export interface TableWho {
	readonly seatOf: (id: string) => GameSeat | undefined;
	readonly you: string;
}

/** While a question is asked: who answered it, in the order they did, and everyone's points. */
export function questionTable(view: QuizPhaseViews['question'], who: TableWho): Table {
	return tableOf({ players: view.players, done: view.answered, points: view.scores }, who);
}

/**
 * At a question's reveal: everyone by their points now, most first, equal points in the room's
 * order, as the ranking under the reveal settles, with what the question gave each.
 */
export function revealTable(view: QuizPhaseViews['reveal'], who: TableWho): Table {
	const totals = Object.fromEntries(view.players.map((id) => [id, view.scores[id] ?? 0]));
	const ranked = standingsOf(totals, view.players).map(({ id }) => id);
	return tableOf({ players: ranked, points: view.scores, gains: view.result.points }, who);
}
