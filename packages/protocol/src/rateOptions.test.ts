import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import {
	RATE_GUESS_SECONDS,
	RATE_PRESET_MINUTES,
	RATE_PRESETS,
	RATE_RANGES,
	RATE_RESULT_SECONDS,
	RATE_REVEAL_SECONDS,
	RATE_WRITE_SECONDS,
	readRateOptions,
	selectRate,
	type RateOptions,
} from './rateOptions';
import { SELECT_GAME_ERROR_CODES } from './roomActions';

/** The options as the room holds them, defaults filled in: the server's defaults. */
const held: RateOptions = {
	rounds: 2,
	writeSec: 45,
	rateSec: 15,
	revealSec: 5,
	resultSec: 10,
};

/** The options a built action sends, or null when none was built. */
const sent = (options: Partial<RateOptions>) => {
	const action = selectRate(options);
	return action === null ? null : (action.payload as { options: unknown }).options;
};

describe('Rate’s options', () => {
	it('take the contract’s values', () => {
		expect(RATE_RANGES).toEqual({ rounds: { min: 1, max: 8 } });
		expect(RATE_WRITE_SECONDS).toEqual([30, 45, 60, 90]);
		expect(RATE_GUESS_SECONDS).toEqual([8, 12, 15, 20]);
		expect(RATE_REVEAL_SECONDS).toEqual([3, 5]);
		expect(RATE_RESULT_SECONDS).toEqual([5, 10]);
	});

	it('suggest the contract’s presets, Normal at the server’s defaults', () => {
		expect(RATE_PRESETS).toEqual({
			quick: { rounds: 1, writeSec: 45, rateSec: 15 },
			normal: { rounds: 2, writeSec: 45, rateSec: 15 },
			long: { rounds: 5, writeSec: 45, rateSec: 15 },
		});
		const { rounds, writeSec, rateSec } = held;
		expect(RATE_PRESETS.normal).toEqual({ rounds, writeSec, rateSec });
		for (const [pace, preset] of Object.entries(RATE_PRESETS)) {
			expect(sent(preset), pace).toEqual(preset);
		}
	});

	it('say about how long each preset plays', () => {
		expect(RATE_PRESET_MINUTES).toEqual({ quick: 3, normal: 5, long: 12 });
		expect(Object.keys(RATE_PRESET_MINUTES)).toEqual(Object.keys(RATE_PRESETS));
	});
});

describe('readRateOptions', () => {
	it('reads the options as the room holds them', () => {
		expect(readRateOptions(held)).toEqual(held);
	});

	it('reads a value a newer server takes, and leaves out options it doesn’t know', () => {
		const newer = { ...held, rounds: 12, writeSec: 120, rateSec: 30, hints: true };
		expect(readRateOptions(newer)).toEqual({ ...held, rounds: 12, writeSec: 120, rateSec: 30 });
	});

	it('refuses off-shape options', () => {
		const offShape = [
			null,
			undefined,
			2,
			[],
			{ ...held, rounds: '2' },
			{ ...held, writeSec: null },
			{ ...held, rateSec: undefined },
			{ ...held, revealSec: '5' },
			{ ...held, resultSec: [10] },
		];
		for (const value of offShape) {
			expect(() => readRateOptions(value), JSON.stringify(value)).toThrow(ProtocolError);
		}
	});
});

describe('selectRate', () => {
	it('picks Rate from a preset', () => {
		expect(selectRate(RATE_PRESETS.quick)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'rate', options: RATE_PRESETS.quick },
			errors: SELECT_GAME_ERROR_CODES,
		});
	});

	it('picks it field by field, or at its defaults', () => {
		expect(sent(held)).toEqual(held);
		expect(sent({ ...RATE_PRESETS.long, writeSec: 90 })).toEqual({
			rounds: 5,
			writeSec: 90,
			rateSec: 15,
		});
		expect(sent({ revealSec: 3 })).toEqual({ revealSec: 3 });
		expect(sent({})).toEqual({});
		expect(selectRate()).toEqual(selectRate({}));
		expect(sent({ rounds: undefined } as unknown as Partial<RateOptions>)).toEqual({});
	});

	it('sends every value within the ranges, at each edge', () => {
		const { rounds } = RATE_RANGES;
		const within: Partial<RateOptions>[] = [
			{ rounds: rounds.min },
			{ rounds: rounds.max },
			...RATE_WRITE_SECONDS.map((writeSec) => ({ writeSec })),
			...RATE_GUESS_SECONDS.map((rateSec) => ({ rateSec })),
			...RATE_REVEAL_SECONDS.map((revealSec) => ({ revealSec })),
			...RATE_RESULT_SECONDS.map((resultSec) => ({ resultSec })),
		];
		for (const options of within) expect(sent(options), JSON.stringify(options)).toEqual(options);
	});

	it('never sends a value out of its range', () => {
		const { rounds } = RATE_RANGES;
		const outside = [
			{ rounds: rounds.min - 1 },
			{ rounds: rounds.max + 1 },
			{ rounds: 2.5 },
			{ rounds: Number.NaN },
			{ rounds: Number.POSITIVE_INFINITY },
			{ rounds: '2' },
			{ rounds: null },
			{ writeSec: 29 },
			{ writeSec: 40 },
			{ writeSec: 91 },
			{ writeSec: '45' },
			{ rateSec: 7 },
			{ rateSec: 10 },
			{ rateSec: 21 },
			{ rateSec: '15' },
			{ revealSec: 2 },
			{ revealSec: 4 },
			{ revealSec: 6 },
			{ revealSec: '5' },
			{ resultSec: 4 },
			{ resultSec: 7 },
			{ resultSec: 11 },
			{ resultSec: '10' },
			{ ...held, resultSec: null },
		];
		for (const options of outside) {
			expect(selectRate(options as Partial<RateOptions>), JSON.stringify(options)).toBeNull();
		}
	});

	it('sends only the options the contract defines', () => {
		const extra = { rounds: 3, hints: true } as Partial<RateOptions>;
		expect(sent(extra)).toEqual({ rounds: 3 });
	});
});
