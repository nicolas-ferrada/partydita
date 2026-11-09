// Who the player plays against, and everyone else, table by table, as the production client lists
// them: the player's rivals first, then each other table in the server's order; only those dealt
// into the hand have a row, so a rival who left has none and nothing breaks.
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, VIEWS, ZOE } from './fixtures';
import { otherRowsOf, rowsOf } from './table';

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

describe('otherRowsOf', () => {
	it('lists the other tables’ rows one after another, a divider before each table but the first', () => {
		expect(otherRowsOf([[ANA, BETO], [CARO, DANI, ZOE], [AUDIENCE_SEAT]])).toEqual([
			{ id: ANA, divided: false },
			{ id: BETO, divided: false },
			{ id: CARO, divided: true },
			{ id: DANI, divided: false },
			{ id: ZOE, divided: false },
			{ id: AUDIENCE_SEAT, divided: true },
		]);
		expect(otherRowsOf([])).toEqual([]);
	});
});
