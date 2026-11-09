import { describe, expect, it } from 'vitest';
import {
	DILEMMA_COUNT_CHOICES,
	DILEMMA_PICK_SECONDS,
	DILEMMA_PRESET_MINUTES,
	DILEMMA_PRESETS,
	DILEMMA_RANGES,
	readDilemmaOptions,
	selectDilemma,
	type DilemmaOptions,
} from './dilemmaOptions';
import { ProtocolError } from './parse';
import { SELECT_GAME_ERROR_CODES } from './roomActions';

/** The options as the room holds them, defaults filled in: the contract's example. */
const held: DilemmaOptions = { dilemmas: 10, pickSec: 15 };

/** The options a built action sends, or null when none was built. */
const sent = (options: Partial<DilemmaOptions>) => {
	const action = selectDilemma(options);
	return action === null ? null : (action.payload as { options: unknown }).options;
};

describe('Dilemma’s options', () => {
	it('take the contract’s values: 1 to 20 dilemmas, and 10, 12, 15, 20 or 30 s to pick', () => {
		expect(DILEMMA_RANGES).toEqual({ dilemmas: { min: 1, max: 20 } });
		expect(DILEMMA_PICK_SECONDS).toEqual([10, 12, 15, 20, 30]);
	});

	it('offer the dilemmas the official lobby offers, each within the range', () => {
		expect(DILEMMA_COUNT_CHOICES).toEqual([5, 10, 15, 20]);
		for (const dilemmas of DILEMMA_COUNT_CHOICES) {
			expect(dilemmas).toBeGreaterThanOrEqual(DILEMMA_RANGES.dilemmas.min);
			expect(dilemmas).toBeLessThanOrEqual(DILEMMA_RANGES.dilemmas.max);
		}
	});

	it('suggest the contract’s presets, each setting both options, Normal at the defaults', () => {
		expect(DILEMMA_PRESETS).toEqual({
			quick: { dilemmas: 5, pickSec: 15 },
			normal: { dilemmas: 10, pickSec: 15 },
			long: { dilemmas: 15, pickSec: 15 },
		});
		expect(DILEMMA_PRESETS.normal).toEqual(held);
		for (const preset of Object.values(DILEMMA_PRESETS)) {
			expect(Object.keys(preset).sort()).toEqual(Object.keys(held).sort());
			expect(DILEMMA_COUNT_CHOICES).toContain(preset.dilemmas);
			expect(DILEMMA_PICK_SECONDS).toContain(preset.pickSec);
		}
	});

	it('say about how long each preset plays, as the lobby says it', () => {
		expect(DILEMMA_PRESET_MINUTES).toEqual({ quick: 2, normal: 3, long: 5 });
		expect(Object.keys(DILEMMA_PRESET_MINUTES)).toEqual(Object.keys(DILEMMA_PRESETS));
	});
});

describe('readDilemmaOptions', () => {
	it('reads the options as the room holds them', () => {
		expect(readDilemmaOptions(held)).toEqual(held);
		expect(readDilemmaOptions(DILEMMA_PRESETS.quick)).toEqual(DILEMMA_PRESETS.quick);
	});

	it('reads a value a newer server takes, and leaves out options it doesn’t know', () => {
		const newer = { dilemmas: 30, pickSec: 45, mood: 'spicy' };
		expect(readDilemmaOptions(newer)).toEqual({ dilemmas: 30, pickSec: 45 });
	});

	it('refuses off-shape options', () => {
		const offShape = [
			null,
			undefined,
			10,
			[],
			{ ...held, dilemmas: '10' },
			{ ...held, dilemmas: undefined },
			{ ...held, pickSec: null },
			{ ...held, pickSec: Number.NaN },
			{ dilemmas: 10 },
		];
		for (const value of offShape) {
			expect(() => readDilemmaOptions(value), JSON.stringify(value)).toThrow(ProtocolError);
		}
	});
});

describe('selectDilemma', () => {
	it('picks Dilemma from each preset, with both options', () => {
		expect(selectDilemma(DILEMMA_PRESETS.quick)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'dilemma', options: DILEMMA_PRESETS.quick },
			errors: SELECT_GAME_ERROR_CODES,
		});
		expect(sent(DILEMMA_PRESETS.normal)).toEqual(DILEMMA_PRESETS.normal);
		expect(sent(DILEMMA_PRESETS.long)).toEqual(DILEMMA_PRESETS.long);
	});

	it('picks it field by field, or at its defaults', () => {
		expect(sent(held)).toEqual(held);
		expect(sent({ ...DILEMMA_PRESETS.quick, pickSec: 30 })).toEqual({ dilemmas: 5, pickSec: 30 });
		expect(sent({ dilemmas: 7 })).toEqual({ dilemmas: 7 });
		expect(sent({ pickSec: 12 })).toEqual({ pickSec: 12 });
		expect(sent({})).toEqual({});
		expect(selectDilemma()).toEqual(selectDilemma({}));
		expect(sent({ dilemmas: undefined } as unknown as Partial<DilemmaOptions>)).toEqual({});
	});

	it('sends every value within the ranges, at each edge', () => {
		const { dilemmas } = DILEMMA_RANGES;
		const within: Partial<DilemmaOptions>[] = [
			{ dilemmas: dilemmas.min },
			{ dilemmas: dilemmas.min + 1 },
			{ dilemmas: dilemmas.max - 1 },
			{ dilemmas: dilemmas.max },
			...DILEMMA_COUNT_CHOICES.map((count) => ({ dilemmas: count })),
			...DILEMMA_PICK_SECONDS.map((pickSec) => ({ pickSec })),
		];
		for (const options of within) expect(sent(options), JSON.stringify(options)).toEqual(options);
	});

	it('never sends a value out of its range', () => {
		const { dilemmas } = DILEMMA_RANGES;
		const outside = [
			{ dilemmas: dilemmas.min - 1 },
			{ dilemmas: dilemmas.max + 1 },
			{ dilemmas: -1 },
			{ dilemmas: 1.5 },
			{ dilemmas: 10.0001 },
			{ dilemmas: Number.NaN },
			{ dilemmas: Number.POSITIVE_INFINITY },
			{ dilemmas: '10' },
			{ dilemmas: null },
			{ pickSec: 9 },
			{ pickSec: 11 },
			{ pickSec: 25 },
			{ pickSec: 31 },
			{ pickSec: 0 },
			{ pickSec: 12.5 },
			{ pickSec: '15' },
			{ pickSec: null },
			{ ...held, dilemmas: 21 },
			{ ...held, pickSec: 60 },
		];
		for (const options of outside) {
			expect(selectDilemma(options as Partial<DilemmaOptions>), JSON.stringify(options)).toBeNull();
		}
	});

	it('sends only the options the contract defines', () => {
		const extra = { dilemmas: 5, mood: 'spicy' } as Partial<DilemmaOptions>;
		expect(sent(extra)).toEqual({ dilemmas: 5 });
	});
});
