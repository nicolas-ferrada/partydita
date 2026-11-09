import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { SELECT_GAME_ERROR_CODES } from './roomActions';
import {
	readTwentyOneOptions,
	selectTwentyOne,
	TWENTY_ONE_DECIDE_SECONDS,
	TWENTY_ONE_HAND_CHOICES,
	TWENTY_ONE_PRESET_MINUTES,
	TWENTY_ONE_PRESETS,
	TWENTY_ONE_RANGES,
	type TwentyOneOptions,
} from './twentyOneOptions';

/** The options as the room holds them, defaults filled in: the contract's example. */
const held: TwentyOneOptions = { hands: 10, decideSec: 20, doubleLast: true };

/** The options a built action sends, or null when none was built. */
const sent = (options: Partial<TwentyOneOptions>) => {
	const action = selectTwentyOne(options);
	return action === null ? null : (action.payload as { options: unknown }).options;
};

describe('21’s options', () => {
	it('take the contract’s values: 1 to 15 hands, and 10, 15, 20 or 30 s to decide', () => {
		expect(TWENTY_ONE_RANGES).toEqual({ hands: { min: 1, max: 15 } });
		expect(TWENTY_ONE_DECIDE_SECONDS).toEqual([10, 15, 20, 30]);
	});

	it('suggest the contract’s presets, each setting all three options, Normal at the defaults', () => {
		expect(TWENTY_ONE_PRESETS).toEqual({
			quick: { hands: 5, decideSec: 15, doubleLast: true },
			normal: { hands: 10, decideSec: 20, doubleLast: true },
			long: { hands: 15, decideSec: 20, doubleLast: true },
		});
		expect(TWENTY_ONE_PRESETS.normal).toEqual(held);
		for (const preset of Object.values(TWENTY_ONE_PRESETS)) {
			expect(Object.keys(preset).sort()).toEqual(Object.keys(held).sort());
			expect(TWENTY_ONE_DECIDE_SECONDS).toContain(preset.decideSec);
			expect(sent(preset)).toEqual(preset);
		}
	});

	it('offer the presets’ own hands, from fewest to most, each within the range', () => {
		const presets = Object.values(TWENTY_ONE_PRESETS).map((preset) => preset.hands);
		expect(TWENTY_ONE_HAND_CHOICES).toEqual(presets);
		expect(TWENTY_ONE_HAND_CHOICES).toEqual([5, 10, 15]);
		for (const hands of TWENTY_ONE_HAND_CHOICES) {
			expect(hands).toBeGreaterThanOrEqual(TWENTY_ONE_RANGES.hands.min);
			expect(hands).toBeLessThanOrEqual(TWENTY_ONE_RANGES.hands.max);
		}
	});

	it('say about how long each preset plays, as the lobby says it', () => {
		expect(TWENTY_ONE_PRESET_MINUTES).toEqual({ quick: 2, normal: 4, long: 6 });
		expect(Object.keys(TWENTY_ONE_PRESET_MINUTES)).toEqual(Object.keys(TWENTY_ONE_PRESETS));
	});
});

describe('readTwentyOneOptions', () => {
	it('reads the options as the room holds them', () => {
		expect(readTwentyOneOptions(held)).toEqual(held);
		expect(readTwentyOneOptions(TWENTY_ONE_PRESETS.quick)).toEqual(TWENTY_ONE_PRESETS.quick);
		const round = { hands: 1, decideSec: 15, doubleLast: false };
		expect(readTwentyOneOptions(round)).toEqual(round);
	});

	it('reads a value a newer server takes, and leaves out options it doesn’t know', () => {
		const newer = { hands: 21, decideSec: 45, doubleLast: false, dealer: true };
		expect(readTwentyOneOptions(newer)).toEqual({ hands: 21, decideSec: 45, doubleLast: false });
	});

	it('refuses off-shape options', () => {
		const offShape = [
			null,
			undefined,
			10,
			[],
			{ ...held, hands: '10' },
			{ ...held, hands: undefined },
			{ ...held, decideSec: null },
			{ ...held, decideSec: Number.NaN },
			{ ...held, doubleLast: 'true' },
			{ ...held, doubleLast: 1 },
			{ hands: 10, decideSec: 20 },
		];
		for (const value of offShape) {
			expect(() => readTwentyOneOptions(value), JSON.stringify(value)).toThrow(ProtocolError);
		}
	});
});

describe('selectTwentyOne', () => {
	it('picks 21 from each preset, with all three options', () => {
		expect(selectTwentyOne(TWENTY_ONE_PRESETS.quick)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'twenty_one', options: TWENTY_ONE_PRESETS.quick },
			errors: SELECT_GAME_ERROR_CODES,
		});
		expect(sent(TWENTY_ONE_PRESETS.normal)).toEqual(TWENTY_ONE_PRESETS.normal);
		expect(sent(TWENTY_ONE_PRESETS.long)).toEqual(TWENTY_ONE_PRESETS.long);
	});

	it('picks it field by field, or at its defaults', () => {
		expect(sent(held)).toEqual(held);
		expect(sent({ ...TWENTY_ONE_PRESETS.long, decideSec: 30 })).toEqual({
			hands: 15,
			decideSec: 30,
			doubleLast: true,
		});
		expect(sent({ hands: 7 })).toEqual({ hands: 7 });
		expect(sent({ decideSec: 10 })).toEqual({ decideSec: 10 });
		expect(sent({ doubleLast: false })).toEqual({ doubleLast: false });
		expect(sent({})).toEqual({});
		expect(selectTwentyOne()).toEqual(selectTwentyOne({}));
		expect(sent({ hands: undefined } as unknown as Partial<TwentyOneOptions>)).toEqual({});
	});

	it('sends every value within the ranges, at each edge', () => {
		const { hands } = TWENTY_ONE_RANGES;
		const within: Partial<TwentyOneOptions>[] = [
			{ hands: hands.min },
			{ hands: hands.min + 1 },
			{ hands: hands.max - 1 },
			{ hands: hands.max },
			...TWENTY_ONE_HAND_CHOICES.map((count) => ({ hands: count })),
			...TWENTY_ONE_DECIDE_SECONDS.map((decideSec) => ({ decideSec })),
			{ doubleLast: true },
			{ doubleLast: false },
		];
		expect(within.slice(0, 4)).toEqual([{ hands: 1 }, { hands: 2 }, { hands: 14 }, { hands: 15 }]);
		for (const options of within) expect(sent(options), JSON.stringify(options)).toEqual(options);
	});

	it('never sends a value out of its range', () => {
		const outside = [
			{ hands: 0 },
			{ hands: 16 },
			{ hands: -1 },
			{ hands: 1.5 },
			{ hands: 10.0001 },
			{ hands: Number.NaN },
			{ hands: Number.POSITIVE_INFINITY },
			{ hands: '10' },
			{ hands: null },
			{ decideSec: 9 },
			{ decideSec: 12 },
			{ decideSec: 25 },
			{ decideSec: 31 },
			{ decideSec: 0 },
			{ decideSec: 20.5 },
			{ decideSec: '20' },
			{ decideSec: null },
			{ doubleLast: 'true' },
			{ doubleLast: 1 },
			{ doubleLast: 0 },
			{ doubleLast: null },
			{ ...held, hands: 16 },
			{ ...held, decideSec: 60 },
			{ ...held, doubleLast: 'false' },
		];
		for (const options of outside) {
			expect(
				selectTwentyOne(options as Partial<TwentyOneOptions>),
				JSON.stringify(options),
			).toBeNull();
		}
	});

	it('sends only the options the contract defines', () => {
		const extra = { hands: 5, dealer: true } as Partial<TwentyOneOptions>;
		expect(sent(extra)).toEqual({ hands: 5 });
	});
});
