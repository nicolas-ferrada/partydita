// The table's row as Trivia reads it: while a question is asked, who answered, in the order they
// did, with everyone's points; at its reveal, everyone by their points, most first, with what the
// question gave each. Never the audience's seat, which has no chip.
import { AUDIENCE_SEAT, readQuizGame, type QuizPhaseViews } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, AUDIENCE_VIEWS, BETO, CARO, DANI, SEATS, VIEWS } from './fixtures';
import { questionTable, revealTable } from './table';

/** A fixture's view of `phase`, read as the screen reads it. */
function viewIn<Phase extends 'question' | 'reveal'>(
	phase: Phase,
	view: object,
): QuizPhaseViews[Phase] {
	const game = readQuizGame({ phase, view });
	if (game?.phase !== phase) throw new Error(`no ${phase}`);
	return game.view as QuizPhaseViews[Phase];
}

const who = { seatOf: (id: string) => SEATS.find((seat) => seat.id === id), you: BETO };

describe('questionTable', () => {
	it('marks who answered, in the view’s order, with everyone’s points, and counts them', () => {
		const table = questionTable(viewIn('question', VIEWS.question), who);
		expect(table.chips.map(({ seat, mark, value, gain }) => [seat.id, mark, value, gain])).toEqual([
			[ANA, 'done', { points: 1785 }, 0],
			[BETO, 'done', { points: 1630 }, 0],
			[CARO, null, { points: 880 }, 0],
			[DANI, null, { points: 0 }, 0],
		]);
		expect(table.chips.map((chip) => chip.you)).toEqual([false, true, false, false]);
		expect(table.count).toEqual({ ready: 2, total: 4 });
	});

	it('has no chip for the audience’s seat, nor counts it', () => {
		const view = { ...AUDIENCE_VIEWS.question, answered: [AUDIENCE_SEAT, ANA] };
		const table = questionTable(viewIn('question', view), who);
		expect(table.chips.map(({ seat }) => seat.id)).toEqual([ANA, BETO, CARO, DANI]);
		expect(table.count).toEqual({ ready: 1, total: 4 });
	});
});

describe('revealTable', () => {
	it('orders everyone by their points now, most first, with what the question gave them', () => {
		const table = revealTable(viewIn('reveal', VIEWS.reveal), who);
		expect(table.chips.map(({ seat, mark, value, gain }) => [seat.id, mark, value, gain])).toEqual([
			[ANA, null, { points: 2710 }, 925],
			[BETO, null, { points: 1630 }, 0],
			[CARO, null, { points: 880 }, 0],
			[DANI, null, { points: 0 }, 0],
		]);
	});

	it('keeps the room’s order between equal points', () => {
		const scores = { [ANA]: 900, [BETO]: 1200, [CARO]: 900, [DANI]: 1200 };
		const table = revealTable(viewIn('reveal', { ...VIEWS.reveal, scores }), who);
		expect(table.chips.map(({ seat }) => seat.id)).toEqual([BETO, DANI, ANA, CARO]);
	});

	it('has no chip for the audience’s seat, whatever it scored', () => {
		const table = revealTable(viewIn('reveal', AUDIENCE_VIEWS.reveal), who);
		expect(table.chips.map(({ seat }) => seat.id)).toEqual([ANA, BETO, CARO, DANI]);
	});
});
