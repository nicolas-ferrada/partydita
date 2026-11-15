// The table's row as Dilemma reads it: while a dilemma is picked, who picked it, in the order they
// did, with everyone's points; at its reveal, everyone's points with what the dilemma gave each.
// Never the audience's seat, which has no chip.
import { readDilemmaGame, type DilemmaPhaseViews } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, AUDIENCE_VIEWS, BETO, CARO, DANI, SEATS, VIEWS } from './fixtures';
import { chooseTable, revealTable } from './table';

/** A fixture's view of `phase`, read as the screen reads it. */
function viewIn<Phase extends 'choose' | 'reveal'>(
	phase: Phase,
	view: object,
): DilemmaPhaseViews[Phase] {
	const game = readDilemmaGame({ phase, view });
	if (game?.phase !== phase) throw new Error(`no ${phase}`);
	return game.view as DilemmaPhaseViews[Phase];
}

const who = { seatOf: (id: string) => SEATS.find((seat) => seat.id === id), you: BETO };

describe('chooseTable', () => {
	it('marks who picked, in the order they did, with everyone’s points, and counts them', () => {
		const table = chooseTable(viewIn('choose', { ...VIEWS.choose, picked: [CARO, ANA] }), who);
		expect(
			table.chips.map(({ seat, mark, doneAt, value }) => [seat.id, mark, doneAt, value]),
		).toEqual([
			[ANA, 'done', 1, { points: 4 }],
			[BETO, null, null, { points: 3 }],
			[CARO, 'done', 0, { points: 2 }],
			[DANI, null, null, { points: 1 }],
		]);
		expect(table.chips.map((chip) => chip.you)).toEqual([false, true, false, false]);
		expect(table.count).toEqual({ ready: 2, total: 4 });
	});

	it('has no chip for the audience’s seat, nor counts it', () => {
		const view = { ...AUDIENCE_VIEWS.choose, picked: [...AUDIENCE_VIEWS.choose.players].reverse() };
		const table = chooseTable(viewIn('choose', view), who);
		expect(table.chips.map(({ seat }) => seat.id)).toEqual([ANA, BETO, CARO, DANI]);
		expect(table.count).toEqual({ ready: 4, total: 4 });
	});
});

describe('revealTable', () => {
	it('has everyone’s points, in the view’s order, with what the dilemma gave each, and no mark', () => {
		const table = revealTable(viewIn('reveal', VIEWS.reveal), who);
		expect(table.chips.map(({ seat, mark, value, gain }) => [seat.id, mark, value, gain])).toEqual([
			[ANA, null, { points: 5 }, 1],
			[BETO, null, { points: 3 }, 0],
			[CARO, null, { points: 3 }, 1],
			[DANI, null, { points: 1 }, 0],
		]);
	});

	it('has no chip for the audience’s seat, whatever it scored', () => {
		const table = revealTable(viewIn('reveal', AUDIENCE_VIEWS.reveal), who);
		expect(table.chips.map(({ seat }) => seat.id)).toEqual([ANA, BETO, CARO, DANI]);
	});
});
