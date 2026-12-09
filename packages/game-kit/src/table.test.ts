// The table's row as a game reads it off its view: a chip for each one seated, in the view's order,
// its mark and its value, how many of how many did it, and each chip's words, as a screen reader
// hears them, in English and Spanish.
import { translator } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import { chipOf, chipWords, tableOf, valueWords, type TableChip } from './table';

const ANA = 'p-ana';
const BETO = 'p-beto';
const CARO = '@bot-caro';
const DANI = 'p-dani';
const AUDIENCE = '@publico';
const GONE = 'p-gone';

const seat = (id: string, name: string, extra: Partial<GameSeat> = {}): GameSeat => ({
	id,
	name,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot: false,
	away: false,
	...extra,
});

const SEATS = [
	seat(ANA, 'Ana'),
	seat(BETO, 'Beto'),
	seat(CARO, 'Caro', { bot: true }),
	seat(DANI, 'Dani', { away: true }),
];
const seatOf = (id: string): GameSeat | undefined => SEATS.find((one) => one.id === id);
const who = { seatOf, you: BETO };
const players = [ANA, BETO, CARO, DANI, AUDIENCE, GONE];

const en = translator('en');
const es = translator('es');

/** Each chip as its id and its mark. */
const marks = (chips: readonly TableChip[]): [string, TableChip['mark']][] =>
	chips.map((chip) => [chip.seat.id, chip.mark]);

describe('tableOf', () => {
	it('has a chip for each one seated, in the view’s order, never the audience’s seat or one who left', () => {
		const { chips } = tableOf({ players }, who);
		expect(chips.map((chip) => chip.seat.id)).toEqual([ANA, BETO, CARO, DANI]);
		expect(chips.map((chip) => chip.you)).toEqual([false, true, false, false]);
	});

	it('marks who did it, in the order they did it, and counts as the who’s-done row does', () => {
		// Dani is away and hasn't done it: the count doesn't wait on him. The audience's seat did it,
		// and has neither a chip nor a place in the count.
		const table = tableOf({ players, done: [AUDIENCE, CARO, ANA] }, who);
		expect(marks(table.chips)).toEqual([
			[ANA, 'done'],
			[BETO, null],
			[CARO, 'done'],
			[DANI, null],
		]);
		expect(table.chips.map((chip) => chip.doneAt)).toEqual([1, null, 0, null]);
		expect(table.count).toEqual({ ready: 2, total: 3 });
	});

	it('marks whose turn it is, unless they did it already', () => {
		expect(marks(tableOf({ players, turn: CARO }, who).chips)).toEqual([
			[ANA, null],
			[BETO, null],
			[CARO, 'turn'],
			[DANI, null],
		]);
		expect(tableOf({ players, done: [CARO], turn: CARO }, who).chips[2]?.mark).toBe('done');
	});

	it('puts each one’s points at their chip’s end, with what they gained, where the view has them', () => {
		const { chips } = tableOf(
			{ players, points: { [ANA]: 1820, [BETO]: 1630 }, gains: { [BETO]: 290 } },
			who,
		);
		expect(chips.map((chip) => chip.value)).toEqual([
			{ points: 1820 },
			{ points: 1630 },
			null,
			null,
		]);
		expect(chips.map((chip) => chip.gain)).toEqual([0, 290, 0, 0]);
	});

	it('has nothing done, and nobody’s turn, where the view says neither', () => {
		const table = tableOf({ players }, who);
		expect(marks(table.chips).every(([, mark]) => mark === null)).toBe(true);
		expect(table.count).toEqual({ ready: 0, total: 3 });
	});
});

describe('chipWords', () => {
	const [ana, beto, , dani] = tableOf(
		{ players, done: [ANA, DANI], points: { [ANA]: 1820, [BETO]: 1630, [DANI]: 980 } },
		who,
	).chips;

	it('says a chip as one item: their name, their points and its mark', () => {
		expect(ana && chipWords(en, ana)).toBe(
			`Ana, ${en('kit.points', { count: 1820 })}, ${en('kit.tableDone')}`,
		);
		expect(ana && chipWords(es, ana)).toBe(
			`Ana, ${es('kit.points', { count: 1820 })}, ${es('kit.tableDone')}`,
		);
	});

	it('says the player’s own, and one away, as a list of players says them', () => {
		expect(beto && chipWords(en, beto)).toBe(
			`${en('kit.you', { name: 'Beto' })}, ${en('kit.points', { count: 1630 })}`,
		);
		expect(dani && chipWords(es, dani)).toBe(
			`${es('kit.away', { name: 'Dani' })}, ${es('kit.points', { count: 980 })}, ${es('kit.tableDone')}`,
		);
	});

	it('says the points and the marks in the game’s words, where it has its own', () => {
		expect(
			ana && chipWords(en, ana, { points: (count) => `${count} pts`, marks: { done: 'answered' } }),
		).toBe('Ana, 1820 pts, answered');
		const turn = { ...chipOf(seat(ANA, 'Ana'), false), mark: 'turn' } as const;
		expect(chipWords(en, turn)).toBe(`Ana, ${en('kit.tableTurn')}`);
		expect(chipWords(en, turn, { marks: { turn: 'writing' } })).toBe('Ana, writing');
	});

	it('says a level, what they gained, a note and the host’s mark', () => {
		const host = {
			...chipOf(seat(ANA, 'Ana'), false),
			value: { level: 12 },
			note: 'wrote this one',
			host: true,
		};
		expect(chipWords(en, host)).toBe(
			`Ana, ${en('member.levelLabel', { level: 12 })}, wrote this one, ${en('member.host')}`,
		);
		const gained = { ...chipOf(seat(ANA, 'Ana'), false), value: { points: 1920 }, gain: 290 };
		expect(chipWords(es, gained)).toBe(
			`Ana, ${es('kit.points', { count: 1920 })}, ${es('kit.gained', { points: 290 })}`,
		);
	});
});

describe('valueWords', () => {
	it('shows points as the language writes a number, and a level as a lobby does', () => {
		expect(valueWords(en, { points: 1820 })).toBe('1,820');
		expect(valueWords(es, { points: 980 })).toBe('980');
		expect(valueWords(en, { level: 12 })).toBe(en('member.level', { level: 12 }));
		expect(valueWords(es, { level: 4 })).toBe(es('member.level', { level: 4 }));
	});
});
