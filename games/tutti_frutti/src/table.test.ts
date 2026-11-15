import { readTuttiFruttiGame, type TuttiFruttiGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, AUDIENCE_VIEWS, BETO, CARO, DANI, SEATS, VIEWS } from './fixtures';
import { tableIn, type TableFor } from './table';

const gameOf = (phase: string, views: object = VIEWS, extra: object = {}): TuttiFruttiGame => {
	const read = readTuttiFruttiGame({
		phase,
		view: { ...(views as Record<string, object>)[phase], ...extra },
	});
	if (read === null) throw new Error(phase);
	return read;
};

const FOR: TableFor = {
	seatOf: (id) => SEATS.find((seat) => seat.id === id),
	you: BETO,
	writes: true,
	asRound: false,
	held: false,
};

/** Each chip's id, mark and points, in the row's order. */
const chipsOf = (game: TuttiFruttiGame, extra: Partial<TableFor> = {}) =>
	tableIn(game, { ...FOR, ...extra })?.table.chips.map(({ seat, mark, value, you }) => ({
		id: seat.id,
		mark,
		points: value !== null && 'points' in value ? value.points : null,
		you,
	}));

describe('tableIn', () => {
	it('checks who wrote their category, counts them, and shows on a phone to one who writes', () => {
		const shown = tableIn(gameOf('category_write'), FOR);
		expect(chipsOf(gameOf('category_write'))).toEqual([
			{ id: ANA, mark: 'done', points: 0, you: false },
			{ id: BETO, mark: null, points: 0, you: true },
			{ id: CARO, mark: null, points: 0, you: false },
			{ id: DANI, mark: null, points: 0, you: false },
		]);
		expect(shown?.table.count).toEqual({ ready: 1, total: 4 });
		expect(shown).toMatchObject({ counted: true, phone: true });
	});

	it('leaves the players’ categories’ row to a computer for one who watches or the audience', () => {
		expect(tableIn(gameOf('category_write'), { ...FOR, writes: false })).toMatchObject({
			counted: true,
			phone: false,
		});
	});

	it('marks nobody while the categories are drawn and the round is written, with everyone’s points', () => {
		for (const phase of ['category_draw', 'writing', 'closing']) {
			const shown = tableIn(gameOf(phase), FOR);
			expect(shown, phase).toMatchObject({ counted: false, phone: false });
			expect(
				shown?.table.chips.every(({ mark }) => mark === null),
				phase,
			).toBe(true);
		}
		expect(chipsOf(gameOf('writing'))?.map(({ points }) => points)).toEqual([25, 30, 10, 15]);
	});

	it('checks who said they’re ready in the review and the round’s result, never on a phone', () => {
		expect(chipsOf(gameOf('review'))?.map(({ mark }) => mark)).toEqual(['done', null, null, null]);
		const result = gameOf('round_result', VIEWS, { ready: [CARO, BETO] });
		expect(chipsOf(result)?.map(({ mark }) => mark)).toEqual([null, 'done', 'done', null]);
		expect(tableIn(result, FOR)).toMatchObject({ counted: false, phone: false });
	});

	it('shows the points from before the round while its moment plays, and the server’s after it', () => {
		const result = gameOf('round_result');
		expect(chipsOf(result)?.map(({ points }) => points)).toEqual([30, 55, 20, 15]);
		expect(chipsOf(result, { held: true })?.map(({ points }) => points)).toEqual([25, 30, 10, 15]);
	});

	it('shows no points as a round of a match, whose banner holds them', () => {
		for (const phase of ['category_write', 'writing', 'round_result']) {
			expect(
				chipsOf(gameOf(phase), { asRound: true })?.every(({ points }) => points === null),
				phase,
			).toBe(true);
		}
	});

	it('gives the audience’s seat no chip, and has no row at the game’s end', () => {
		const result = gameOf('round_result', AUDIENCE_VIEWS);
		expect(chipsOf(result)?.map(({ id }) => id)).toEqual([ANA, BETO, CARO, DANI]);
		expect(tableIn(gameOf('game_over'), FOR)).toBeNull();
	});
});
