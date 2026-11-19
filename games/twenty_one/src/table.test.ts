// Who the player plays against, and everyone else, table by table: the player's rivals first, then
// each other table in the server's order, as a line with a check on who stood and, once every hand
// turned, who won there in the player's table's words; only those dealt into the hand count, so a
// rival who left has none and nothing breaks.
import { namesList, namesOf } from '@partydita/game-kit';
import { AUDIENCE_SEAT, readTwentyOneGame, type TwentyOnePhaseViews } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	DANI,
	ELI,
	FER,
	FIVE,
	GUS,
	HUGO,
	IVAN,
	kit,
	NINE,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import { sayVerdict } from './result';
import { rowsOf, tableLinesOf } from './table';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

/** A hand's seats, each dealt in, and its tables as the server seated them. */
function handOf(tables: readonly (readonly string[])[], left: readonly string[] = []) {
	const ids = tables.flat().filter((id) => !left.includes(id));
	return { hands: Object.fromEntries(ids.map((id) => [id, {}])), tables };
}

describe('rowsOf', () => {
	it('lists the player’s rival first, then the other table', () => {
		expect(rowsOf(VIEWS.play, BETO)).toEqual({ rivals: [ANA], others: [[CARO, DANI]] });
		expect(rowsOf(VIEWS.play, CARO)).toEqual({ rivals: [DANI], others: [[ANA, BETO]] });
	});

	it('lists both rivals at a table of three, in its order', () => {
		const hand = handOf([
			[ANA, CARO, BETO],
			[DANI, ZOE],
		]);
		expect(rowsOf(hand, BETO)).toEqual({ rivals: [ANA, CARO], others: [[DANI, ZOE]] });
	});

	it('lists two players alone, with no other table', () => {
		expect(rowsOf(handOf([[ANA, BETO]]), BETO)).toEqual({ rivals: [ANA], others: [] });
	});

	it('lists every table, in the server’s order, to one who watches', () => {
		expect(rowsOf(VIEWS.play, ZOE)).toEqual({
			rivals: [],
			others: [
				[ANA, BETO],
				[CARO, DANI],
			],
		});
	});

	it('lists twelve players as six tables of two', () => {
		const ids = Array.from({ length: 12 }, (_, seat) => `p-${seat + 1}`);
		const tables = Array.from({ length: 6 }, (_, table) => ids.slice(table * 2, table * 2 + 2));
		const rows = rowsOf(handOf(tables), 'p-7');
		expect(rows.rivals).toEqual(['p-8']);
		expect(rows.others).toEqual(tables.filter((table) => !table.includes('p-7')));
		expect(rows.others.flat()).toHaveLength(10);
	});

	it('gives no row to a rival who left, who the tables may still name', () => {
		const hand = handOf(
			[
				[ANA, BETO],
				[CARO, DANI],
			],
			[ANA],
		);
		expect(rowsOf(hand, BETO)).toEqual({ rivals: [], others: [[CARO, DANI]] });
	});

	it('drops a table whose players all left, and keeps the rest of one that lost one', () => {
		const hand = handOf(
			[
				[ANA, BETO],
				[CARO, DANI, ZOE],
			],
			[CARO, ZOE],
		);
		expect(rowsOf(hand, ANA)).toEqual({ rivals: [BETO], others: [[DANI]] });
		expect(rowsOf(handOf([[ANA, BETO], [CARO]], [CARO]), ANA).others).toEqual([]);
	});

	it('lists the audience’s seat as one more player, where the server seated it', () => {
		const hand = handOf([
			[ANA, BETO],
			[AUDIENCE_SEAT, CARO],
		]);
		expect(rowsOf(hand, CARO)).toEqual({ rivals: [AUDIENCE_SEAT], others: [[ANA, BETO]] });
	});

	it('never takes Object’s own keys for a player dealt in', () => {
		const hand = { hands: {}, tables: [['constructor', BETO]] };
		expect(rowsOf(hand, BETO)).toEqual({ rivals: [], others: [] });
	});
});

describe('tableLinesOf', () => {
	/** The fuller room's hand settled, as the protocol reads it. */
	const settledOf = (view: object): TwentyOnePhaseViews['result'] => {
		const game = readTwentyOneGame({ phase: 'result', view });
		if (game?.phase !== 'result') throw new Error('not a result');
		return game.view;
	};

	it('makes each other table a line, its seats in its order, a check on those who stood', () => {
		const { others } = rowsOf(NINE.play, BETO);
		expect(tableLinesOf(NINE.play, others, null, false)).toEqual([
			{
				seats: [
					{ id: DANI, done: false },
					{ id: ELI, done: true },
				],
				verdict: null,
			},
			{
				seats: [
					{ id: FER, done: true },
					{ id: GUS, done: false },
				],
				verdict: null,
			},
			{
				seats: [
					{ id: HUGO, done: true },
					{ id: IVAN, done: false },
				],
				verdict: null,
			},
		]);
	});

	it('checks everyone once the hand settled, and says nothing more until every hand turned', () => {
		const settled = settledOf(NINE.result);
		const lines = tableLinesOf(settled, rowsOf(settled, BETO).others, settled, false);
		expect(lines.flatMap(({ seats }) => seats).every(({ done }) => done)).toBe(true);
		expect(lines.map(({ verdict }) => verdict)).toEqual([null, null, null]);
	});

	it('says who won each table once every hand turned: one, a tie, or everyone over', () => {
		const settled = settledOf(NINE.result);
		const lines = tableLinesOf(settled, rowsOf(settled, BETO).others, settled, true);
		expect(lines.map(({ verdict }) => verdict)).toEqual([
			{ kind: 'won', ids: [ELI], total: 18 },
			{ kind: 'won', ids: [FER, GUS], total: 17 },
			{ kind: 'allBust' },
		]);
	});

	it('words each table’s verdict as the player’s own table says it, in each language', () => {
		const settled = settledOf(NINE.result);
		const seats = new Map(NINE.seats.map((seat) => [seat.id, seat]));
		const { nameOf } = namesOf(kit, () => ({ you: BETO, seats }));
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const said = tableLinesOf(settled, rowsOf(settled, BETO).others, settled, true).map(
				({ verdict }) => verdict && sayVerdict(texts, nameOf, verdict),
			);
			expect(said, language).toEqual([
				texts('table.wins', { names: 'Eli', total: 18 }),
				texts('table.tie', { names: namesList(['Fer', 'Gus'], texts('and')), total: 17 }),
				texts('table.allBust'),
			]);
		}
	});

	it('lists every table to one who watches, and none where the player has the only one', () => {
		expect(tableLinesOf(VIEWS.play, rowsOf(VIEWS.play, ZOE).others, null, false)).toHaveLength(2);
		const two = {
			hands: { [ANA]: { done: false }, [BETO]: { done: true } },
			tables: [[ANA, BETO]],
		};
		expect(tableLinesOf(two, rowsOf(two, BETO).others, null, false)).toEqual([]);
	});

	it('says no verdict at a table left with one, whom no one played', () => {
		const settled = settledOf(FIVE.result);
		const lines = tableLinesOf(settled, [[ELI]], settled, true);
		expect(lines).toEqual([{ seats: [{ id: ELI, done: true }], verdict: null }]);
	});

	it('never takes Object’s own keys for a hand', () => {
		const view = { hands: {} };
		expect(tableLinesOf(view, [['constructor', 'toString']], null, false)).toEqual([
			{
				seats: [
					{ id: 'constructor', done: false },
					{ id: 'toString', done: false },
				],
				verdict: null,
			},
		]);
	});
});
