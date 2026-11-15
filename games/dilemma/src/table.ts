// The table's row, as Dilemma reads it off its view: while a dilemma is picked, who picked it,
// never what, with everyone's points; at its reveal, everyone's points with what the dilemma gave
// each. The server counts every point; this only reads what it sent.
import { tableOf, type GameSeat, type Table } from '@partydita/game-kit';
import type { DilemmaPhaseViews } from '@partydita/protocol';

/** Who's who, as the screen knows it. */
export interface TableWho {
	readonly seatOf: (id: string) => GameSeat | undefined;
	readonly you: string;
}

/** While a dilemma is picked: who picked it, in the order they did, and everyone's points. */
export function chooseTable(view: DilemmaPhaseViews['choose'], who: TableWho): Table {
	return tableOf({ players: view.players, done: view.picked, points: view.scores }, who);
}

/** At its reveal: everyone's points now, with what the dilemma gave each. */
export function revealTable(view: DilemmaPhaseViews['reveal'], who: TableWho): Table {
	return tableOf({ players: view.players, points: view.scores, gains: view.result.points }, who);
}
