import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { readQuizPrivate } from './quizPrivate';

/** The contract's example: the player answered option 1 of question 4. */
const answered = { index: 3, role: 'player', choice: 1 };
const waiting = { index: 3, role: 'player', choice: null };
const spectator = { index: 3, role: 'spectator' };

describe('readQuizPrivate', () => {
	it('reads each private view the contract lists', () => {
		const views = [answered, waiting, { ...answered, choice: 0 }, spectator, null];
		for (const view of views) expect(readQuizPrivate(view)).toEqual(view);
	});

	it('reads one for another question as it came, for the screen to tell', () => {
		const earlier = { index: 2, role: 'player', choice: 3 };
		expect(readQuizPrivate(earlier)).toEqual(earlier);
		expect(readQuizPrivate({ ...spectator, index: 9 })).toEqual({ ...spectator, index: 9 });
	});

	it('gives a spectator no answer', () => {
		const watching = readQuizPrivate({ ...spectator, choice: 2 });
		expect(watching).toEqual(spectator);
		expect(watching !== null && 'choice' in watching).toBe(false);
	});

	it('narrows the player’s answer by its role', () => {
		const view = readQuizPrivate(answered);
		if (view?.role !== 'player') throw new Error('a player’s view should read as one');
		const choice: number | null = view.choice;
		expect(choice).toBe(1);
	});

	it('leaves out fields it doesn’t know', () => {
		expect(readQuizPrivate({ ...answered, at: 5 })).toEqual(answered);
	});

	it('refuses an off-shape private view', () => {
		const offShape = [
			undefined,
			1,
			'player',
			{ role: 'spectator' },
			{ index: 3, role: 'audience' },
			{ index: 3, role: 'player' },
			{ ...answered, choice: '1' },
			{ ...answered, index: null },
		];
		for (const view of offShape) {
			expect(() => readQuizPrivate(view), JSON.stringify(view)).toThrow(ProtocolError);
		}
	});
});
