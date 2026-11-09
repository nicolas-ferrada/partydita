import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { readRatePrivate } from './ratePrivate';

/** The contract's example: a seated player's in `writing`, before they send a but. */
const writing = {
	round: 1,
	role: 'player',
	target: 7,
	but: null,
	idea: 'always replies to emails at 3 a.m.',
	ideasLeft: 3,
};

/** In `rating`, with the player's guess for the but on screen. */
const rating = { round: 1, role: 'player', target: 7, index: 2, own: false, rating: 6 };

/** In `reveal`. */
const reveal = { round: 1, role: 'player', target: 7 };

/** In `round_result` and `game_over`. */
const after = { round: 1, role: 'player', target: null };

const spectator = { round: 1, role: 'spectator' };

describe('readRatePrivate', () => {
	it('reads each private view the contract lists', () => {
		const views = [
			writing,
			{ ...writing, but: 'claps when the plane lands', ideasLeft: 0 },
			{ ...writing, idea: null },
			{ ...writing, target: null },
			rating,
			{ ...rating, own: true, rating: null },
			{ ...rating, target: null, rating: null },
			reveal,
			{ ...reveal, target: null },
			after,
			spectator,
			null,
		];
		for (const view of views) expect(readRatePrivate(view), JSON.stringify(view)).toEqual(view);
	});

	it('reads one for another round or but as it came, for the screen to tell', () => {
		const earlier = { ...rating, index: 1 };
		expect(readRatePrivate(earlier)).toEqual(earlier);
		expect(readRatePrivate({ ...spectator, round: 2 })).toEqual({ ...spectator, round: 2 });
	});

	it('gives a spectator no number', () => {
		const watching = readRatePrivate({ ...spectator, target: 4 });
		expect(watching).toEqual(spectator);
		expect(watching !== null && 'target' in watching).toBe(false);
	});

	it('narrows the player’s view by its shape', () => {
		const writes = readRatePrivate(writing);
		if (writes?.role !== 'player' || !('ideasLeft' in writes)) {
			throw new Error('a writing view should read as one');
		}
		const idea: string | null = writes.idea;
		expect(idea).toBe(writing.idea);

		const guesses = readRatePrivate(rating);
		if (guesses?.role !== 'player' || !('own' in guesses)) {
			throw new Error('a rating view should read as one');
		}
		const guess: number | null = guesses.rating;
		expect([guesses.index, guesses.own, guess]).toEqual([2, false, 6]);
	});

	it('leaves out fields it doesn’t know', () => {
		expect(readRatePrivate({ ...reveal, at: 5 })).toEqual(reveal);
		expect(readRatePrivate({ ...rating, at: 5 })).toEqual(rating);
	});

	it('refuses an off-shape private view', () => {
		const offShape = [
			undefined,
			1,
			'player',
			{ role: 'spectator' },
			{ round: 1, role: 'audience' },
			{ round: 1, role: 'player' },
			{ ...reveal, target: '7' },
			{ ...writing, but: undefined },
			{ ...writing, idea: 3 },
			{ ...writing, ideasLeft: '3' },
			{ ...rating, own: undefined },
			{ ...rating, own: 'no' },
			{ ...rating, rating: '6' },
			{ ...rating, index: null },
			{ ...rating, round: null },
		];
		for (const view of offShape) {
			expect(() => readRatePrivate(view), JSON.stringify(view)).toThrow(ProtocolError);
		}
	});
});
