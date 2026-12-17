import { describe, expect, it } from 'vitest';
import { readDoodleChainPrivate } from './doodleChainPrivate';
import { ProtocolError } from './parse';

describe('readDoodleChainPrivate', () => {
	it('reads a seated player’s writing, with their idea and how many more they may ask for', () => {
		expect(
			readDoodleChainPrivate({
				role: 'player',
				turn: 0,
				chain: 2,
				prev: null,
				idea: 'a cat on a bike',
				ideasLeft: 3,
			}),
		).toEqual({
			role: 'player',
			turn: 0,
			chain: 2,
			prev: null,
			idea: 'a cat on a bike',
			ideasLeft: 3,
		});
	});

	it('reads the phrase to draw and the drawing to describe, blank too, with no idea', () => {
		expect(
			readDoodleChainPrivate({
				role: 'player',
				turn: 1,
				chain: 1,
				prev: { kind: 'text', text: 'a cat on a bike' },
			}),
		).toEqual({
			role: 'player',
			turn: 1,
			chain: 1,
			prev: { kind: 'text', text: 'a cat on a bike' },
			idea: null,
			ideasLeft: null,
		});
		for (const drawing of ['2:1', null]) {
			expect(
				readDoodleChainPrivate({
					role: 'player',
					turn: 2,
					chain: 0,
					prev: { kind: 'drawing', drawing },
				}),
			).toMatchObject({ prev: { kind: 'drawing', drawing } });
		}
	});

	it('reads the "me encanta" given in the reveal, by album', () => {
		expect(readDoodleChainPrivate({ role: 'player', likes: { 0: 2, 3: 1 } })).toEqual({
			role: 'player',
			likes: { 0: 2, 3: 1 },
		});
	});

	it('reads a spectator’s, and none', () => {
		expect(readDoodleChainPrivate({ role: 'spectator' })).toEqual({ role: 'spectator' });
		expect(readDoodleChainPrivate(null)).toBeNull();
	});

	it('refuses one off the contract’s shape', () => {
		for (const off of [
			{ role: 'impostor' },
			{ role: 'player', turn: 1, chain: 1 },
			{ role: 'player', turn: 1, chain: 1, prev: { kind: 'text' } },
			{ role: 'player', turn: 2, chain: 1, prev: { kind: 'drawing' } },
			{ role: 'player', likes: { 0: 'one' } },
		]) {
			expect(() => readDoodleChainPrivate(off), JSON.stringify(off)).toThrow(ProtocolError);
		}
	});
});
