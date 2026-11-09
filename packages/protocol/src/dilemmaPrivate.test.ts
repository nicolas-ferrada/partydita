import { describe, expect, it } from 'vitest';
import { readDilemmaPrivate } from './dilemmaPrivate';
import type { DilemmaSide } from './dilemmaView';
import { ProtocolError } from './parse';

/** The contract's example: the player picked the first option of the 4th dilemma. */
const picked = { index: 3, role: 'player', choice: 0 };
const waiting = { index: 3, role: 'player', choice: null };
const spectator = { index: 3, role: 'spectator' };

describe('readDilemmaPrivate', () => {
	it('reads each private view the contract lists', () => {
		const views = [picked, { ...picked, choice: 1 }, waiting, spectator, null];
		for (const view of views) expect(readDilemmaPrivate(view)).toEqual(view);
	});

	it('reads one for another dilemma as it came, for the screen to tell', () => {
		const earlier = { index: 2, role: 'player', choice: 1 };
		expect(readDilemmaPrivate(earlier)).toEqual(earlier);
		expect(readDilemmaPrivate({ ...spectator, index: 9 })).toEqual({ ...spectator, index: 9 });
	});

	it('gives a spectator no pick', () => {
		const watching = readDilemmaPrivate({ ...spectator, choice: 1 });
		expect(watching).toEqual(spectator);
		expect(watching !== null && 'choice' in watching).toBe(false);
	});

	it('narrows the player’s pick by its role', () => {
		const view = readDilemmaPrivate({ ...picked, choice: 1 });
		if (view?.role !== 'player') throw new Error('a player’s view should read as one');
		const choice: DilemmaSide | null = view.choice;
		expect(choice).toBe(1);
	});

	it('leaves out fields it doesn’t know', () => {
		expect(readDilemmaPrivate({ ...picked, at: 5 })).toEqual(picked);
	});

	it('refuses an off-shape private view', () => {
		const offShape = [
			undefined,
			1,
			'player',
			{ role: 'spectator' },
			{ index: 3, role: 'audience' },
			{ index: 3, role: 'player' },
			{ ...picked, choice: 2 },
			{ ...picked, choice: -1 },
			{ ...picked, choice: '0' },
			{ ...picked, choice: true },
			{ ...picked, index: null },
		];
		for (const view of offShape) {
			expect(() => readDilemmaPrivate(view), JSON.stringify(view)).toThrow(ProtocolError);
		}
	});
});
