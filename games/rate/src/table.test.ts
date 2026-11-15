// The table's row as Rate reads it, phase by phase: who wrote theirs, with the writing's count;
// who guessed the but on screen, with the view's own count, never recounted, and never its author,
// whom the view keeps secret; at its reveal, what it gave each, its author too; everyone's points in
// each; and none where the phase shows everyone already. Never the audience's seat, which has no
// chip. The words are the game's, in English and Spanish.
import { AUDIENCE_SEAT, readRateGame, type RateGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, SEATS, seatedView, translatorOf, VIEWS } from './fixtures';
import { rowIn } from './table';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);
const who = { seatOf: (id: string) => SEATS.find((seat) => seat.id === id), you: BETO };
/** A fixture's game in `phase`, read as the screen reads it. */
function game(phase: RateGame['phase'], view: object = VIEWS[phase]): RateGame {
	const read = readRateGame({ phase, view });
	if (read === null) throw new Error(`no ${phase}`);
	return read;
}

/** Each chip as its id, mark, points and gain. */
const chipsOf = (row: ReturnType<typeof rowIn>) =>
	row?.table.chips.map(({ seat, mark, value, gain }) => [seat.id, mark, value, gain]);

describe('rowIn', () => {
	it('marks who wrote theirs while everyone writes, with the writing’s count, in each language', () => {
		const row = rowIn(game('writing'), who, t);
		expect(chipsOf(row)).toEqual([
			[ANA, null, { points: 0 }, 0],
			[BETO, null, { points: 0 }, 0],
			[CARO, 'done', { points: 0 }, 0],
			[DANI, 'done', { points: 0 }, 0],
		]);
		expect(row?.words).toBe(t('writing.progress', { ready: 2, total: 4 }));
		expect(row?.marks).toEqual({ done: en['table.wrote'] });
		const spanish = translatorOf(es);
		expect(rowIn(game('writing'), who, spanish)?.words).toBe(
			spanish('writing.progress', { ready: 2, total: 4 }),
		);
	});

	it('marks who guessed the but on screen, and counts as the view does, never recounting', () => {
		// The view says 1 of 3 may guess and did, whoever it lists as having guessed.
		const view = { ...VIEWS.rating, raters: [CARO, DANI] };
		const row = rowIn(game('rating', view), who, t);
		expect(chipsOf(row)).toEqual([
			[ANA, null, { points: 2 }, 0],
			[BETO, null, { points: 3 }, 0],
			[CARO, 'done', { points: 3 }, 0],
			[DANI, 'done', { points: 0 }, 0],
		]);
		expect(row?.words).toBe(t('rating.count', { guessed: 1, guessers: 3 }));
		expect(row?.marks).toEqual({ done: en['table.guessed'] });
	});

	it('never notes who wrote the but on screen while it’s guessed', () => {
		const row = rowIn(game('rating'), who, t);
		expect(row?.table.chips.map(({ note }) => note)).toEqual([null, null, null, null]);
	});

	it('gives each what the but gave them at its reveal, its author too, with no mark', () => {
		const row = rowIn(game('reveal'), who, t);
		// Ana wrote it, for 2; Beto and Caro guessed it, for 2 and 3; Dani missed.
		expect(chipsOf(row)).toEqual([
			[ANA, null, { points: 4 }, 2],
			[BETO, null, { points: 5 }, 2],
			[CARO, null, { points: 5 }, 3],
			[DANI, null, { points: 0 }, 0],
		]);
		expect(row?.words).toBeUndefined();
	});

	it('has no chip for the audience’s seat', () => {
		for (const phase of ['writing', 'rating', 'reveal'] as const) {
			const row = rowIn(game(phase, seatedView(phase)), { ...who, you: AUDIENCE_SEAT }, t);
			expect(
				row?.table.chips.map(({ seat }) => seat.id),
				phase,
			).toEqual([ANA, BETO, CARO, DANI]);
		}
	});

	it('has none where the phase shows everyone already', () => {
		expect(rowIn(game('round_result'), who, t)).toBeNull();
		expect(rowIn(game('game_over'), who, t)).toBeNull();
	});
});
