// What a question's reveal reads of the view, as the production client does: each option in the
// player's order with how it stands and who picked it, how the player did with the server's points,
// and where everyone stood before it. Every answer and point is the view's.
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, VIEWS, ZOE } from './fixtures';
import { displayOrder } from './order';
import { outcomeOf, revealedOptions, totalsBefore } from './reveal';

const view = VIEWS.reveal;

describe('revealedOptions', () => {
	it('puts the options in the player’s own order, each by its place on screen', () => {
		for (const you of [ANA, BETO, CARO, ZOE]) {
			const shown = revealedOptions(view, you);
			expect(
				shown.map(({ option }) => option),
				you,
			).toEqual(displayOrder(you, view.index, view.question.options.length));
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

describe('totalsBefore', () => {
	it('takes what the question gave each player off the server’s totals', () => {
		expect(totalsBefore(view)).toEqual({ [ANA]: 1785, [BETO]: 1630, [CARO]: 880, [DANI]: 0 });
	});

	it('counts those the view gives no points or total as nothing', () => {
		const partial = {
			...view,
			players: [ANA, ZOE],
			result: { ...view.result, points: { [ANA]: 925 } },
		};
		expect(totalsBefore(partial)).toEqual({ [ANA]: 1785, [ZOE]: 0 });
	});
});
