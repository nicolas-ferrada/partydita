// What a question's reveal reads of the view, as the production client does: each option in the
// player's order with how it stands and who picked it, and how the player did with the server's
// points; in the audience, by the vote their screen kept, never the seat's, and with no points. Every
// answer and point is the view's.
import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { ANA, BETO, CARO, DANI, VIEWS, ZOE } from './fixtures';
import { optionOrder } from './order';
import { outcomeOf, revealedOptions } from './reveal';

const view = VIEWS.reveal;

describe('revealedOptions', () => {
	it('puts the options in the player’s own order, each by its place on screen', () => {
		for (const you of [ANA, BETO, CARO, ZOE]) {
			const shown = revealedOptions(view, you);
			expect(
				shown.map(({ option }) => option),
				you,
			).toEqual(optionOrder(you, view.index, view.question.options.length));
			expect(
				shown.map(({ place }) => place),
				you,
			).toEqual([0, 1, 2, 3]);
		}
	});

	it('marks the right answer and the player’s wrong one, and leaves the rest aside', () => {
		const looks = (you: string): Record<number, string> =>
			Object.fromEntries(revealedOptions(view, you).map(({ option, look }) => [option, look]));
		// Beto picked Sydney, the first; Canberra, the second, is right.
		expect(looks(BETO)).toEqual({ 0: 'wrong', 1: 'right', 2: 'neutral', 3: 'neutral' });
		// Ana got it right: nothing of hers is wrong.
		expect(looks(ANA)).toEqual({ 0: 'neutral', 1: 'right', 2: 'neutral', 3: 'neutral' });
		// Caro gave no answer, and Zoe watched.
		expect(looks(CARO)).toEqual(looks(ANA));
		expect(looks(ZOE)).toEqual(looks(ANA));
	});

	it('shows who picked each option, of those at the table, in the room’s order', () => {
		const many = {
			...view,
			players: [ANA, BETO, CARO, DANI],
			result: {
				...view.result,
				// One who left still has a choice in the view: the table's faces leave them out.
				choices: { [ANA]: 1, [BETO]: 1, [CARO]: 3, [DANI]: 1, 'p-gone': 1 },
			},
		};
		const pickers = Object.fromEntries(
			revealedOptions(many, BETO).map(({ option, pickers }) => [option, pickers]),
		);
		expect(pickers).toEqual({ 0: [], 1: [ANA, BETO, DANI], 2: [], 3: [CARO] });
	});
});

describe('outcomeOf', () => {
	it('says the player was right, with the points the server gave them', () => {
		expect(outcomeOf(view, ANA)).toEqual({ kind: 'right', points: 925 });
		const doubled = { ...view, result: { ...view.result, points: { [ANA]: 1850 } } };
		expect(outcomeOf(doubled, ANA)).toEqual({ kind: 'right', points: 1850 });
	});

	it('says the player was wrong, or gave no answer', () => {
		expect(outcomeOf(view, BETO)).toEqual({ kind: 'wrong' });
		expect(outcomeOf(view, CARO)).toEqual({ kind: 'none' });
		// One the view lists no choice of.
		expect(outcomeOf(view, ZOE)).toEqual({ kind: 'none' });
	});
});

describe('in the audience', () => {
	// The seat answered Canberra, the right one, with Ana; Beto picked Sydney.
	const seated = {
		...view,
		players: [ANA, BETO, CARO, DANI, AUDIENCE_SEAT],
		result: {
			choices: { ...view.result.choices, [AUDIENCE_SEAT]: 1 },
			points: { ...view.result.points, [AUDIENCE_SEAT]: 910 },
		},
	};

	it('marks the member’s own vote, never the seat’s, in the seat’s order', () => {
		const looks = (voted: number | null): Record<number, string> =>
			Object.fromEntries(
				revealedOptions(seated, AUDIENCE_SEAT, { voted }).map(({ option, look }) => [option, look]),
			);
		expect(looks(0)).toEqual({ 0: 'wrong', 1: 'right', 2: 'neutral', 3: 'neutral' });
		expect(looks(1)).toEqual({ 0: 'neutral', 1: 'right', 2: 'neutral', 3: 'neutral' });
		expect(looks(null)).toEqual(looks(1));
		expect(
			revealedOptions(seated, AUDIENCE_SEAT, { voted: 3 }).map(({ option }) => option),
		).toEqual(optionOrder(AUDIENCE_SEAT, view.index, 4));
	});

	it('shows the seat among who picked its answer', () => {
		const pickers = Object.fromEntries(
			revealedOptions(seated, AUDIENCE_SEAT, { voted: 0 }).map(({ option, pickers }) => [
				option,
				pickers,
			]),
		);
		expect(pickers[1]).toEqual([ANA, AUDIENCE_SEAT]);
	});

	it('says how the member’s own vote did, with no points, since the seat’s aren’t theirs', () => {
		expect(outcomeOf(seated, AUDIENCE_SEAT, { voted: 1 })).toEqual({ kind: 'right', points: null });
		expect(outcomeOf(seated, AUDIENCE_SEAT, { voted: 2 })).toEqual({ kind: 'wrong' });
		expect(outcomeOf(seated, AUDIENCE_SEAT, { voted: null })).toEqual({ kind: 'none' });
	});
});
