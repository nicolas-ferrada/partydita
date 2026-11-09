import { describe, expect, it } from 'vitest';
import {
	HIDDEN_WORD_AUTO,
	HIDDEN_WORD_AUTO_MAX_SECONDS,
	HIDDEN_WORD_PRESET_MINUTES,
	HIDDEN_WORD_PRESETS,
	HIDDEN_WORD_RANGES,
	HIDDEN_WORD_TURN_SECONDS,
	readHiddenWordOptions,
	selectHiddenWord,
	type HiddenWordOptions,
} from './hiddenWordOptions';
import { ProtocolError } from './parse';
import { SELECT_GAME_ERROR_CODES } from './roomActions';

/** The options as the room holds them, defaults filled in: the contract's example. */
const held: HiddenWordOptions = { words: 5, turnSec: 0, autoMaxSec: 15 };

/** The options a built action sends, or null when none was built. */
const sent = (options: Partial<HiddenWordOptions>) => {
	const action = selectHiddenWord(options);
	return action === null ? null : (action.payload as { options: unknown }).options;
};

describe('readHiddenWordOptions', () => {
	it('reads the options as the room holds them', () => {
		expect(readHiddenWordOptions(held)).toEqual(held);
	});

	it('reads a value a newer server takes, and leaves out options it doesn’t know', () => {
		const newer = { ...held, turnSec: 45, words: 12, hints: true };
		expect(readHiddenWordOptions(newer)).toEqual({ ...held, turnSec: 45, words: 12 });
	});

	it('refuses off-shape options', () => {
		const offShape = [
			null,
			undefined,
			5,
			[],
			{ ...held, words: '5' },
			{ ...held, turnSec: undefined },
			{ ...held, autoMaxSec: null },
		];
		for (const value of offShape) {
			expect(() => readHiddenWordOptions(value), JSON.stringify(value)).toThrow(ProtocolError);
		}
	});
});

describe('selectHiddenWord', () => {
	it('picks Hidden Word from each preset, with automatic turns', () => {
		expect(selectHiddenWord(HIDDEN_WORD_PRESETS.quick)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'hidden_word', options: { words: 3, turnSec: HIDDEN_WORD_AUTO } },
			errors: SELECT_GAME_ERROR_CODES,
		});
		expect(sent(HIDDEN_WORD_PRESETS.normal)).toEqual({ words: 5, turnSec: HIDDEN_WORD_AUTO });
		expect(sent(HIDDEN_WORD_PRESETS.long)).toEqual({ words: 8, turnSec: HIDDEN_WORD_AUTO });
	});

	it('says about how long each preset plays', () => {
		expect(HIDDEN_WORD_PRESET_MINUTES).toEqual({ quick: 3, normal: 5, long: 8 });
		expect(Object.keys(HIDDEN_WORD_PRESET_MINUTES)).toEqual(Object.keys(HIDDEN_WORD_PRESETS));
	});

	it('picks it field by field, or at its defaults', () => {
		expect(sent(held)).toEqual(held);
		expect(sent({ ...HIDDEN_WORD_PRESETS.quick, turnSec: 20 })).toEqual({ words: 3, turnSec: 20 });
		expect(sent({ autoMaxSec: 10 })).toEqual({ autoMaxSec: 10 });
		expect(sent({})).toEqual({});
		expect(sent({ words: undefined } as unknown as Partial<HiddenWordOptions>)).toEqual({});
	});

	it('sends every value within the ranges, at each edge', () => {
		const { words } = HIDDEN_WORD_RANGES;
		const within: Partial<HiddenWordOptions>[] = [
			{ words: words.min },
			{ words: words.max },
			...HIDDEN_WORD_TURN_SECONDS.map((turnSec) => ({ turnSec })),
			...HIDDEN_WORD_AUTO_MAX_SECONDS.map((autoMaxSec) => ({ autoMaxSec })),
		];
		for (const options of within) expect(sent(options), JSON.stringify(options)).toEqual(options);
		expect(HIDDEN_WORD_TURN_SECONDS).toContain(HIDDEN_WORD_AUTO);
	});

	it('never sends a value out of its range', () => {
		const { words } = HIDDEN_WORD_RANGES;
		const outside = [
			{ words: words.min - 1 },
			{ words: words.max + 1 },
			{ words: 2.5 },
			{ words: Number.NaN },
			{ words: Number.POSITIVE_INFINITY },
			{ words: '5' },
			{ turnSec: 12 },
			{ turnSec: 60 },
			{ turnSec: -10 },
			{ turnSec: '10' },
			{ autoMaxSec: 20 },
			{ autoMaxSec: HIDDEN_WORD_AUTO },
			{ autoMaxSec: 8 },
			{ ...held, words: null },
		];
		for (const options of outside) {
			expect(
				selectHiddenWord(options as Partial<HiddenWordOptions>),
				JSON.stringify(options),
			).toBeNull();
		}
	});

	it('sends only the options the contract defines', () => {
		const extra = { words: 3, hints: true } as Partial<HiddenWordOptions>;
		expect(sent(extra)).toEqual({ words: 3 });
	});
});
