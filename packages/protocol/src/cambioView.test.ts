import { describe, expect, it } from 'vitest';
import { cambioReachedOf, readCambioGame, type CambioView } from './cambioView';
import { ProtocolError } from './parse';

/** The API contract's own example of a block being played. */
const VIEW = {
	sim: 8,
	mode: 'last',
	players: ['u1', 'u2', '@bot:1'],
	maxHearts: 4,
	block: 2,
	otra: 0,
	seed: 2860486313,
	list: ['cuerda', 'infla', 'carril', 'infla'],
	first: 5,
	speed: 11,
	level: 1,
	sudden: false,
	startsAt: 1765300012345,
	in: ['u1', 'u2', '@bot:1'],
	hearts: { u1: 4, u2: 3, '@bot:1': 2 },
	shared: null,
	results: {
		u1: [1, null, null, null],
		u2: [0, null, null, null],
		'@bot:1': [null, null, null, null],
	},
	extra: {
		u1: [2, null, null, null],
		u2: [0, null, null, null],
		'@bot:1': [null, null, null, null],
	},
	out: {},
	passed: { u1: 4, u2: 4, '@bot:1': 2 },
	points: { u1: 5, u2: 3, '@bot:1': 1 },
	together: 0,
	pairScore: 0,
	record: 0,
	newRecord: false,
	last: {
		block: 1,
		lost: { '@bot:1': 2 },
		out: [],
		extra: { u1: [1, 2, 1, 1], u2: [1, 0, 1, 1], '@bot:1': [1, 0, 0, 0] },
	},
	scores: {},
	winners: [],
	endReason: null,
} satisfies CambioView;

describe('readCambioGame', () => {
	it('reads the contract’s example in every phase but the podium', () => {
		for (const phase of ['ready', 'playing'] as const) {
			expect(readCambioGame({ phase, view: VIEW })).toEqual({ phase, view: VIEW });
		}
	});

	it('keeps a microgame this app doesn’t know as its id', () => {
		const view = { ...VIEW, list: ['infla', 'a_newer_one', 'cuerda', 'infla'] };
		expect(readCambioGame({ phase: 'playing', view })?.view.list).toEqual(view.list);
	});

	it('reads the pair’s shared hearts, score and record in mode duo', () => {
		const view = {
			...VIEW,
			mode: 'duo',
			players: ['u1', 'u2'],
			in: ['u1', 'u2'],
			hearts: {},
			shared: 3,
			together: 6,
			pairScore: 14,
			record: 9,
		};
		expect(readCambioGame({ phase: 'ready', view })?.view).toMatchObject({
			mode: 'duo',
			shared: 3,
			together: 6,
			pairScore: 14,
			record: 9,
		});
	});

	it('reads a round of the Zapping: one block of 4 microgames, at the first level, with no hearts', () => {
		const view = {
			...VIEW,
			mode: 'zapping',
			players: ['u1', 'u2'],
			in: ['u1', 'u2'],
			maxHearts: 0,
			block: 1,
			first: 1,
			list: ['apila', 'tronco', 'salto', 'infla'],
			speed: 12,
			hearts: { u1: 0, u2: 0 },
			results: { u1: [1, 0, null, null], u2: [null, null, null, null] },
			extra: { u1: [3, 0, null, null], u2: [null, null, null, null] },
			passed: { u1: 0, u2: 0 },
			points: { u1: 0, u2: 0 },
			last: null,
		};
		expect(readCambioGame({ phase: 'playing', view })?.view).toMatchObject({
			mode: 'zapping',
			maxHearts: 0,
			hearts: { u1: 0, u2: 0 },
			shared: null,
			list: ['apila', 'tronco', 'salto', 'infla'],
		});
	});

	it('reads how far a player got from a score, its thousands, as the contract does', () => {
		expect([17_000, 9_003, 999, 0, 33_000].map(cambioReachedOf)).toEqual([17, 9, 0, 0, 33]);
	});

	it('reads the podium, which always says why it ended', () => {
		const over = {
			...VIEW,
			scores: { u1: 17_000, u2: 9_003, '@bot:1': 9_001 },
			winners: ['u1'],
			endReason: 'completed',
		};
		expect(readCambioGame({ phase: 'game_over', view: over })?.view.winners).toEqual(['u1']);
		expect(() => readCambioGame({ phase: 'game_over', view: VIEW })).toThrow(ProtocolError);
	});

	it('reads a phase this app doesn’t know as nothing to draw', () => {
		expect(readCambioGame({ phase: 'boss', view: VIEW })).toBeNull();
	});

	it('refuses a view off the API’s shape', () => {
		for (const view of [
			{ ...VIEW, level: 4 },
			{ ...VIEW, mode: 'solo' },
			{ ...VIEW, results: { u1: [2] } },
			{ ...VIEW, sudden: 'no' },
			{ ...VIEW, startsAt: undefined },
			{ ...VIEW, last: { block: 1, lost: {} } },
			{ ...VIEW, last: { block: 1, lost: {}, out: [] } },
			{ ...VIEW, extra: { u1: ['2'] } },
			{ ...VIEW, extra: undefined },
			{ ...VIEW, points: undefined },
			{ ...VIEW, pairScore: null },
		]) {
			expect(() => readCambioGame({ phase: 'playing', view })).toThrow(ProtocolError);
		}
	});
});
