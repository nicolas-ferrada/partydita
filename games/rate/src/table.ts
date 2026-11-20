// The table's row, as Rate reads it off its view, in the phases that have it: while everyone writes,
// who wrote theirs, with how many of how many as the writing's own line counts them; while a but is
// guessed, who guessed it, never what, with how many of those who may guess it did, as the view
// counts them; at a but's reveal, what it gave each, its guessers and its author; each with
// everyone's points. Who wrote the but on screen stays secret until its reveal, as the view keeps
// it. The server counts every point; this only reads what it sent.
import {
	tableOf,
	type GameSeat,
	type GameTranslate,
	type MarkWords,
	type Table,
} from '@partydita/game-kit';
import type { RateGame } from '@partydita/protocol';
import { revealedOf } from './reveal';
import type { en } from './texts/en';

/** Who's who, as the screen knows it. */
export interface TableWho {
	readonly seatOf: (id: string) => GameSeat | undefined;
	readonly you: string;
}

/** The row in a phase: its chips, its count in the game's words, and its marks' words. */
export interface Row {
	readonly table: Table;
	readonly words?: string;
	readonly marks?: MarkWords;
}

/** The table's row in the phase on screen, or null in a phase that shows everyone already. */
export function rowIn(game: RateGame, who: TableWho, t: GameTranslate<typeof en>): Row | null {
	const { view } = game;
	switch (game.phase) {
		case 'writing': {
			const table = tableOf({ players: view.players, done: view.ready, points: view.scores }, who);
			return {
				table,
				words: t('writing.progress', table.count),
				marks: { done: t('table.wrote') },
			};
		}
		case 'rating':
			// Who may guess it, and who of them did, are the view's to count: never recounted here.
			return {
				table: tableOf({ players: view.players, done: view.raters, points: view.scores }, who),
				words: t('rating.count', { guessed: view.guessed, guessers: view.guessers }),
				marks: { done: t('table.guessed') },
			};
		case 'reveal': {
			const but = revealedOf(game.view);
			const gains = but === null ? {} : { ...but.points, [but.by]: but.writer };
			return { table: tableOf({ players: view.players, points: view.scores, gains }, who) };
		}
		default:
			return null;
	}
}
