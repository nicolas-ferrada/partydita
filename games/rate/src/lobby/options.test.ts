import type { LobbySnapshot } from '@partydita/game-kit';
import { RATE_PRESETS, type RateOptions } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { changeRate, holdsRate, paceOf, RATE, rateOptionsOf, setPace } from './options';

/** Rate's options as the room holds them, defaults filled in: the normal pace. */
const HELD: RateOptions = { rounds: 2, writeSec: 45, rateSec: 15, revealSec: 5, resultSec: 10 };

/** The room's lobby, holding Rate with `HELD` unless told otherwise. */
function lobby(selected: LobbySnapshot['selected'] = { id: RATE, options: HELD }) {
	return {
		selected,
		contentLocale: 'es',
		contentLocales: ['es', 'en'],
		mayStart: false,
		members: [],
		bots: null,
	} satisfies LobbySnapshot;
}

const IMPOSTOR = lobby({ id: 'impostor', options: {} });

describe('Rate’s options', () => {
	it('are as the room holds them', () => {
		expect(rateOptionsOf(lobby())).toEqual(HELD);
	});

	it('are none while the room holds another game, or none', () => {
		expect(rateOptionsOf(IMPOSTOR)).toBeUndefined();
		expect(rateOptionsOf(lobby(null))).toBeUndefined();
	});

	it('are none when they’re off the API’s shape', () => {
		expect(rateOptionsOf(lobby({ id: RATE, options: { ...HELD, rounds: '2' } }))).toBeUndefined();
	});
});

describe('whether the room holds a change already', () => {
	it('is so when it holds Rate with every option the change names', () => {
		expect(holdsRate(lobby(), { rounds: 2, rateSec: 15 })).toBe(true);
		expect(holdsRate(lobby(), { rounds: 3 })).toBe(false);
	});

	it('isn’t so while it holds another game, or none', () => {
		expect(holdsRate(IMPOSTOR, { rounds: 2 })).toBe(false);
		expect(holdsRate(lobby(null), { rounds: 2 })).toBe(false);
	});
});

describe('a change of options', () => {
	it('goes out whole, with the change over what the room holds', () => {
		const held = lobby({ id: RATE, options: { ...HELD, revealSec: 3, resultSec: 5 } });
		expect(changeRate(held, { writeSec: 90 })?.payload).toEqual({
			gameId: RATE,
			options: { rounds: 2, writeSec: 90, rateSec: 15, revealSec: 3, resultSec: 5 },
		});
	});

	it('picks Rate with the change alone while the room holds another game', () => {
		expect(changeRate(IMPOSTOR, { rounds: 8 })?.payload).toEqual({
			gameId: RATE,
			options: { rounds: 8 },
		});
	});

	it('goes nowhere when it’s out of the range the server takes', () => {
		expect(changeRate(lobby(), { rateSec: 10 })).toBeNull();
	});
});

describe('a pace', () => {
	it('sends its three options, and keeps the reveal’s and the result’s times as the room holds them', () => {
		const custom = lobby({
			id: RATE,
			options: { rounds: 8, writeSec: 90, rateSec: 8, revealSec: 3, resultSec: 5 },
		});
		for (const pace of ['quick', 'normal', 'long'] as const) {
			expect(setPace(custom, pace)?.payload, pace).toEqual({
				gameId: RATE,
				options: { ...RATE_PRESETS[pace], revealSec: 3, resultSec: 5 },
			});
		}
	});

	it('picks Rate at that pace while the room holds another game', () => {
		expect(setPace(IMPOSTOR, 'quick')?.payload).toEqual({
			gameId: RATE,
			options: RATE_PRESETS.quick,
		});
	});

	it('is the one whose rounds and times the room holds', () => {
		expect(paceOf(HELD)).toBe('normal');
		expect(paceOf({ ...HELD, rounds: 1 })).toBe('quick');
		expect(paceOf({ ...HELD, rounds: 5 })).toBe('long');
		// The reveal's and the result's times are in no pace: they leave it alone.
		expect(paceOf({ ...HELD, revealSec: 3, resultSec: 5 })).toBe('normal');
	});

	it('is none, "Custom", exactly when the room’s rounds or times match none', () => {
		expect(paceOf({ ...HELD, rounds: 3 })).toBeNull();
		expect(paceOf({ ...HELD, writeSec: 60 })).toBeNull();
		expect(paceOf({ ...HELD, rateSec: 20 })).toBeNull();
		expect(paceOf({ ...HELD, rounds: 1, writeSec: 30 })).toBeNull();
	});
});
