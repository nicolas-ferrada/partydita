// The table's row over each phase of the game, read off its view (game-kit's `tableOf`): a chip for
// each one seated at the game, with their points, and a check for who did what the phase asks of
// them: wrote their category, before round 1, or said they're ready, in the review and the round's
// result. While the round's moment plays, their points from before the round, as the ranking it
// holds back. As a round of a match, whose banner holds the match's points, none. The game's end
// shows everyone itself, with no row. A phone has it only as the players' categories' who's-done
// row, under the field of one who writes a category: everywhere else, it's a computer's alone.
import { tableOf, totalsBefore, type GameSeat, type Table } from '@partydita/game-kit';
import type { TuttiFruttiGame, TuttiFruttiPhase } from '@partydita/protocol';

/** The table's row over a phase. */
export interface PhaseTable {
	readonly table: Table;
	/** It says how many are done, in the players' categories' words. */
	readonly counted: boolean;
	/** A phone shows it too, as the who's-done row under the field. */
	readonly phone: boolean;
}

/** Who reads the row, and how the game stands for them. */
export interface TableFor {
	readonly seatOf: (id: string) => GameSeat | undefined;
	/** The player's own id: their chip is outlined. */
	readonly you: string;
	/** The player writes a category before round 1: neither one who watches nor the audience. */
	readonly writes: boolean;
	/** The game plays as a round of a match. */
	readonly asRound: boolean;
	/** The round's moment plays over the screen, which holds the ranking back. */
	readonly held: boolean;
}

/** The phases that ask each player something, which their chip checks once they did it. */
const ASKING: ReadonlySet<TuttiFruttiPhase> = new Set(['category_write', 'review', 'round_result']);

/** The row over `game`'s phase, or null for none. */
export function tableIn(
	game: TuttiFruttiGame,
	{ seatOf, you, writes, asRound, held }: TableFor,
): PhaseTable | null {
	if (game.phase === 'game_over') return null;
	const { view } = game;
	const points =
		game.phase === 'round_result' && held
			? totalsBefore(view.players, view, game.view.result)
			: view.scores;
	const table = tableOf(
		{
			players: view.players,
			done: ASKING.has(game.phase) ? view.ready : [],
			...(asRound ? {} : { points }),
		},
		{ seatOf, you },
	);
	const counted = game.phase === 'category_write';
	return { table, counted, phone: counted && writes };
}
