import { describe, expect, it } from 'vitest';
import { GAME_IDS } from './games';
import { ProtocolError } from './parse';
import { SELECT_GAME_ERROR_CODES } from './roomActions';
import {
	readShuffleOptions,
	selectShuffle,
	SHUFFLE_PRESET_MINUTES,
	SHUFFLE_PRESETS,
	SHUFFLE_RANGES,
	SHUFFLE_WHEEL,
	type ShuffleOptions,
} from './shuffleOptions';

/** The options as the room holds them, defaults filled in: the contract's example. */
const held: ShuffleOptions = { stages: 5, games: [], doubleLast: true };

/** The options a built action sends, or null when none was built. */
const sent = (options: Partial<ShuffleOptions>) => {
	const action = selectShuffle(options);
	return action === null ? null : (action.payload as { options: unknown }).options;
};

describe('The Zapping’s options', () => {
	it('take the contract’s values: 2 to 12 rounds, and none or at least 2 of the wheel’s games', () => {
		expect(SHUFFLE_RANGES).toEqual({ stages: { min: 2, max: 12 }, games: { min: 2 } });
	});

	it('name the wheel’s games as the contract lists them, in its order', () => {
		expect(SHUFFLE_WHEEL).toEqual([
			'impostor',
			'tutti_frutti',
			'rate',
			'dilemma',
			'hidden_word',
			'quiz',
			'twenty_one',
			'cambio',
		]);
	});

	it('list the wheel’s games in the lobby’s order, the Zapping, the awards and Garabato en cadena left out', () => {
		// Garabato en cadena plays in a private room alone, which the Zapping can't tell apart.
		const others = GAME_IDS.filter((id) => !['shuffle', 'awards', 'doodle_chain'].includes(id));
		expect(SHUFFLE_WHEEL).toEqual(others);
	});

	it('never name a retired game', () => {
		for (const retired of ['doubt', 'tap']) {
			expect(SHUFFLE_WHEEL as readonly string[]).not.toContain(retired);
		}
	});

	it('suggest the contract’s presets, each setting every option, Normal at the defaults', () => {
		expect(SHUFFLE_PRESETS).toEqual({
			quick: { stages: 2, games: [], doubleLast: false },
			normal: { stages: 5, games: [], doubleLast: true },
			long: { stages: 10, games: [], doubleLast: true },
		});
		expect(SHUFFLE_PRESETS.normal).toEqual(held);
		for (const preset of Object.values(SHUFFLE_PRESETS)) {
			expect(Object.keys(preset).sort()).toEqual(Object.keys(held).sort());
			expect(sent(preset)).toEqual(preset);
		}
	});

	it('say about how long each preset plays, as the lobby says it', () => {
		expect(SHUFFLE_PRESET_MINUTES).toEqual({ quick: 2, normal: 5, long: 10 });
		expect(Object.keys(SHUFFLE_PRESET_MINUTES)).toEqual(Object.keys(SHUFFLE_PRESETS));
	});
});

describe('readShuffleOptions', () => {
	it('reads the options as the room holds them', () => {
		expect(readShuffleOptions(held)).toEqual(held);
		expect(readShuffleOptions(SHUFFLE_PRESETS.quick)).toEqual(SHUFFLE_PRESETS.quick);
		const picked = { stages: 8, games: ['quiz', 'twenty_one', 'rate'], doubleLast: false };
		expect(readShuffleOptions(picked)).toEqual(picked);
	});

	it('reads a value a newer server takes, and leaves out options it doesn’t know', () => {
		const newer = { stages: 20, games: ['quiz', 'karaoke'], doubleLast: true, mood: 'wild' };
		expect(readShuffleOptions(newer)).toEqual({
			stages: 20,
			games: ['quiz', 'karaoke'],
			doubleLast: true,
		});
	});

	it('refuses off-shape options', () => {
		const offShape = [
			null,
			undefined,
			5,
			[],
			{ ...held, stages: '5' },
			{ ...held, stages: undefined },
			{ ...held, stages: Number.NaN },
			{ ...held, games: null },
			{ ...held, games: 'quiz' },
			{ ...held, games: ['quiz', 7] },
			{ ...held, doubleLast: 'true' },
			{ ...held, doubleLast: null },
			{ stages: 5, games: [] },
		];
		for (const value of offShape) {
			expect(() => readShuffleOptions(value), JSON.stringify(value)).toThrow(ProtocolError);
		}
	});
});

describe('selectShuffle', () => {
	it('picks the Zapping from each preset, with every option', () => {
		expect(selectShuffle(SHUFFLE_PRESETS.normal)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'shuffle', options: { stages: 5, games: [], doubleLast: true } },
			errors: SELECT_GAME_ERROR_CODES,
		});
		expect(sent(SHUFFLE_PRESETS.quick)).toEqual(SHUFFLE_PRESETS.quick);
		expect(sent(SHUFFLE_PRESETS.long)).toEqual(SHUFFLE_PRESETS.long);
	});

	it('picks it field by field, or at its defaults', () => {
		expect(sent({ stages: 8 })).toEqual({ stages: 8 });
		expect(sent({ games: ['quiz', 'rate'] })).toEqual({ games: ['quiz', 'rate'] });
		expect(sent({ doubleLast: false })).toEqual({ doubleLast: false });
		expect(sent({})).toEqual({});
		expect(selectShuffle()).toEqual(selectShuffle({}));
		expect(sent({ stages: undefined } as unknown as Partial<ShuffleOptions>)).toEqual({});
	});

	it('sends every number of rounds within the range, at each edge', () => {
		const { min, max } = SHUFFLE_RANGES.stages;
		for (const stages of [min, min + 1, 5, 8, 10, max - 1, max]) {
			expect(sent({ stages }), String(stages)).toEqual({ stages });
		}
	});

	it('never sends a number of rounds out of the range, nor a fraction', () => {
		const { min, max } = SHUFFLE_RANGES.stages;
		const outside = [
			min - 1,
			max + 1,
			0,
			-1,
			2.5,
			11.999,
			Number.NaN,
			Number.POSITIVE_INFINITY,
			'5',
			null,
		];
		for (const stages of outside) {
			const options = { ...held, stages } as unknown as Partial<ShuffleOptions>;
			expect(selectShuffle(options), String(stages)).toBeNull();
		}
	});

	it('sends no games, for all of them, or any two or more of the wheel’s, each once', () => {
		const within: (readonly string[])[] = [
			[],
			['impostor', 'twenty_one'],
			['quiz', 'rate'],
			['twenty_one', 'quiz', 'dilemma'],
			SHUFFLE_WHEEL,
		];
		for (const games of within) {
			expect(sent({ games }), JSON.stringify(games)).toEqual({ games });
		}
	});

	it('never sends one game alone, a game twice, or a game off the wheel', () => {
		const outside: unknown[] = [
			['quiz'],
			['twenty_one'],
			['quiz', 'quiz'],
			['quiz', 'rate', 'quiz'],
			['quiz', 'doubt'],
			['quiz', 'tap'],
			['quiz', 'shuffle'],
			['quiz', 'awards'],
			['quiz', 'karaoke'],
			['quiz', 'Quiz'],
			['quiz', 7],
			['quiz', null],
			[...SHUFFLE_WHEEL, 'quiz'],
			'quiz',
			null,
			{ 0: 'quiz', 1: 'rate' },
		];
		for (const games of outside) {
			const options = { ...held, games } as unknown as Partial<ShuffleOptions>;
			expect(selectShuffle(options), JSON.stringify(games)).toBeNull();
		}
	});

	it('never sends a double that isn’t true or false', () => {
		for (const doubleLast of ['true', 1, 0, null]) {
			const options = { ...held, doubleLast } as unknown as Partial<ShuffleOptions>;
			expect(selectShuffle(options), String(doubleLast)).toBeNull();
		}
		expect(sent({ doubleLast: true })).toEqual({ doubleLast: true });
	});

	it('sends only the options the contract defines', () => {
		const extra = { stages: 5, mood: 'wild' } as Partial<ShuffleOptions>;
		expect(sent(extra)).toEqual({ stages: 5 });
	});
});
