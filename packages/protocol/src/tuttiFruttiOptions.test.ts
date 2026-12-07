import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { SELECT_GAME_ERROR_CODES } from './roomActions';
import {
	isTuttiFruttiCategoryName,
	readTuttiFruttiOptions,
	selectTuttiFrutti,
	TUTTI_FRUTTI_CATEGORY_NAME,
	TUTTI_FRUTTI_CLASSIC,
	TUTTI_FRUTTI_DECK,
	TUTTI_FRUTTI_GAMER,
	TUTTI_FRUTTI_PRESET_MINUTES,
	TUTTI_FRUTTI_PRESETS,
	TUTTI_FRUTTI_RANGES,
	TUTTI_FRUTTI_WRITE_SECONDS,
	type TuttiFruttiOptions,
} from './tuttiFruttiOptions';

/** The options as the room holds them, defaults filled in. */
const held: TuttiFruttiOptions = {
	rounds: 3,
	categoryMode: 'players',
	categoryCount: 6,
	chosen: [],
	custom: [],
	changeEachRound: true,
	letters: 'classic',
	customLetters: '',
	writeSec: 60,
	bastaMode: 'full',
	responsibleBasta: true,
	bonus: true,
	timeScale: 1,
	gamer: false,
};

/** The options a built action sends, or null when none was built. */
const sent = (options: Partial<TuttiFruttiOptions>) => {
	const action = selectTuttiFrutti(options);
	return action === null ? null : (action.payload as { options: unknown }).options;
};

/** A name `length` characters long, with a letter. */
const named = (length: number) => 'Pizza topping'.padEnd(length, 's').slice(0, length);

/** The first `count` ids of the deck. */
const picked = (count: number) => TUTTI_FRUTTI_DECK.slice(0, count);

describe('the deck', () => {
	it('has its ids once each, the classic ones first', () => {
		expect(TUTTI_FRUTTI_DECK).toHaveLength(148);
		expect(new Set(TUTTI_FRUTTI_DECK).size).toBe(TUTTI_FRUTTI_DECK.length);
		expect(TUTTI_FRUTTI_CLASSIC).toEqual([
			'first_name',
			'animal',
			'fruit_veg',
			'food',
			'country',
			'color',
			'object',
			'job',
		]);
		expect(TUTTI_FRUTTI_DECK.slice(0, TUTTI_FRUTTI_CLASSIC.length)).toEqual(TUTTI_FRUTTI_CLASSIC);
	});

	it('keeps the contract’s order', () => {
		expect(TUTTI_FRUTTI_DECK.slice(8, 12)).toEqual(['last_name', 'city', 'brand', 'sport']);
		expect(TUTTI_FRUTTI_DECK.indexOf('video_game')).toBe(33);
		expect(TUTTI_FRUTTI_DECK.indexOf('embarrassing')).toBe(89);
		expect(TUTTI_FRUTTI_DECK.at(-1)).toBe('has_buttons');
	});

	it('marks its gamer categories, in its order, none of them classic', () => {
		expect(TUTTI_FRUTTI_GAMER).toHaveLength(17);
		const places = TUTTI_FRUTTI_GAMER.map((id) => TUTTI_FRUTTI_DECK.indexOf(id));
		expect(places.every((place) => place >= TUTTI_FRUTTI_CLASSIC.length)).toBe(true);
		expect(places).toEqual([...places].sort((a, b) => a - b));
		expect(TUTTI_FRUTTI_DECK.slice(90, 106)).toEqual(TUTTI_FRUTTI_GAMER.slice(1));
	});
});

describe('the presets', () => {
	it('are the contract’s suggestion', () => {
		const pace = (rounds: number, categoryCount: number, writeSec: number) => ({
			rounds,
			categoryCount,
			writeSec,
			categoryMode: 'players',
			changeEachRound: true,
			letters: 'classic',
			bastaMode: 'full',
			responsibleBasta: true,
			bonus: true,
			timeScale: 1,
		});
		expect(TUTTI_FRUTTI_PRESETS.quick).toMatchObject(pace(2, 5, 60));
		expect(TUTTI_FRUTTI_PRESETS.normal).toMatchObject(pace(3, 6, 60));
		expect(TUTTI_FRUTTI_PRESETS.long).toMatchObject(pace(5, 8, 90));
	});

	it('each say about how long they play', () => {
		expect(Object.keys(TUTTI_FRUTTI_PRESET_MINUTES)).toEqual(Object.keys(TUTTI_FRUTTI_PRESETS));
		const { quick, normal, long } = TUTTI_FRUTTI_PRESET_MINUTES;
		expect(quick < normal && normal < long).toBe(true);
	});

	it('set every option but the gamer categories, Normal at the server’s defaults', () => {
		const { gamer, ...defaults } = held;
		expect(gamer).toBe(false);
		expect(TUTTI_FRUTTI_PRESETS.normal).toEqual(defaults);
		for (const preset of Object.values(TUTTI_FRUTTI_PRESETS)) {
			expect(Object.keys(preset).sort()).toEqual(Object.keys(defaults).sort());
			expect(sent(preset)).toEqual(preset);
		}
	});
});

describe('readTuttiFruttiOptions', () => {
	it('reads the options as the room holds them', () => {
		expect(readTuttiFruttiOptions(held)).toEqual(held);
		const chosen = { ...held, categoryMode: 'chosen', chosen: ['animal'], custom: ['Pizza'] };
		expect(readTuttiFruttiOptions(chosen)).toEqual(chosen);
	});

	it('reads a value a newer server takes, and leaves out options it doesn’t know', () => {
		const newer = { ...held, rounds: 12, writeSec: 45, chosen: ['board_game'], confetti: true };
		expect(readTuttiFruttiOptions(newer)).toEqual({
			...held,
			rounds: 12,
			writeSec: 45,
			chosen: ['board_game'],
		});
	});

	it('refuses off-shape options', () => {
		const offShape = [
			null,
			undefined,
			'players',
			{ ...held, rounds: '3' },
			{ ...held, categoryMode: 'vote' },
			{ ...held, chosen: 'animal' },
			{ ...held, custom: [3] },
			{ ...held, letters: undefined },
			{ ...held, bastaMode: 'some' },
			{ ...held, bonus: 'yes' },
			{ ...held, gamer: undefined },
		];
		for (const value of offShape) {
			expect(() => readTuttiFruttiOptions(value)).toThrow(ProtocolError);
		}
	});
});

describe('isTuttiFruttiCategoryName', () => {
	it('takes a name of 2 to 30 characters with a letter, once its spaces are collapsed', () => {
		const { min, max } = TUTTI_FRUTTI_CATEGORY_NAME;
		for (const name of [
			named(min),
			named(max),
			`  ${named(max)}  `,
			'Pizza     topping',
			'Ñu',
			'7 wonders',
			'Él',
		]) {
			expect(isTuttiFruttiCategoryName(name), name).toBe(true);
		}
	});

	it('refuses one too short, too long, with a link or a mention, or without a letter', () => {
		const { min, max } = TUTTI_FRUTTI_CATEGORY_NAME;
		for (const name of [
			'',
			'   ',
			named(min - 1),
			` ${named(min - 1)} `,
			named(max + 1),
			'see https://example.com',
			'at www.example.com',
			'At WWW.EXAMPLE.COM',
			'ask @luna',
			'1234',
			'!!',
			'42 + 7',
		]) {
			expect(isTuttiFruttiCategoryName(name), name).toBe(false);
		}
	});
});

describe('selectTuttiFrutti', () => {
	it('picks Tutti Frutti from a preset', () => {
		expect(selectTuttiFrutti(TUTTI_FRUTTI_PRESETS.quick)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'tutti_frutti', options: TUTTI_FRUTTI_PRESETS.quick },
			errors: SELECT_GAME_ERROR_CODES,
		});
	});

	it('picks it field by field, or at its defaults', () => {
		expect(sent(held)).toEqual(held);
		expect(sent({ ...TUTTI_FRUTTI_PRESETS.long, gamer: true })).toEqual({
			...TUTTI_FRUTTI_PRESETS.long,
			gamer: true,
		});
		expect(sent({})).toEqual({});
		expect(sent({ rounds: undefined } as unknown as Partial<TuttiFruttiOptions>)).toEqual({});
	});

	it('sends every value within the ranges, at each edge', () => {
		const { rounds, categoryCount, picked: total, custom, customLetters } = TUTTI_FRUTTI_RANGES;
		const customs = (count: number) => Array.from({ length: count }, (_, at) => `Mine ${at}`);
		const within: Partial<TuttiFruttiOptions>[] = [
			{ rounds: rounds.min },
			{ rounds: rounds.max },
			{ categoryCount: categoryCount.min },
			{ categoryCount: categoryCount.max },
			{ categoryMode: 'chosen', chosen: picked(total.min) },
			{ categoryMode: 'chosen', chosen: picked(total.max) },
			{ categoryMode: 'chosen', chosen: picked(2), custom: customs(2) },
			{ categoryMode: 'chosen', chosen: picked(total.max - custom.max), custom: customs(10) },
			{ categoryMode: 'chosen', custom: customs(4) },
			{ chosen: [...TUTTI_FRUTTI_DECK] },
			{ chosen: [...TUTTI_FRUTTI_GAMER] },
			{ custom: customs(custom.max) },
			{ custom: [named(TUTTI_FRUTTI_CATEGORY_NAME.min), named(TUTTI_FRUTTI_CATEGORY_NAME.max)] },
			{ categoryMode: 'random', changeEachRound: true },
			{ categoryMode: 'classic' },
			{ letters: 'easy' },
			{ letters: 'all' },
			{ letters: 'custom', customLetters: 'ABCMÑ'.slice(0, customLetters.min) },
			{ letters: 'custom', customLetters: 'abcmñpst' },
			{ letters: 'custom', customLetters: 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ' },
			{ customLetters: 'ab' },
			...TUTTI_FRUTTI_WRITE_SECONDS.map((writeSec) => ({ writeSec })),
			{ bastaMode: 'all_but_one' },
			{ bastaMode: 'off' },
			{ responsibleBasta: false, bonus: false },
			{ timeScale: 1.5 },
			{ timeScale: 2 },
		];
		for (const options of within) expect(sent(options), JSON.stringify(options)).toEqual(options);
	});

	it('never sends a value out of its range', () => {
		const { rounds, categoryCount, picked: total, custom, customLetters } = TUTTI_FRUTTI_RANGES;
		const { min, max } = TUTTI_FRUTTI_CATEGORY_NAME;
		const customs = (count: number) => Array.from({ length: count }, (_, at) => `Mine ${at}`);
		const outside = [
			{ rounds: rounds.min - 1 },
			{ rounds: rounds.max + 1 },
			{ rounds: 2.5 },
			{ rounds: Number.NaN },
			{ rounds: '3' },
			{ categoryCount: categoryCount.min - 1 },
			{ categoryCount: categoryCount.max + 1 },
			{ categoryMode: 'vote' },
			// Picked deck categories and the host's own, in `chosen` mode.
			{ categoryMode: 'chosen' },
			{ categoryMode: 'chosen', chosen: picked(total.min - 1) },
			{ categoryMode: 'chosen', chosen: picked(total.max + 1) },
			{ categoryMode: 'chosen', chosen: picked(total.max), custom: customs(1) },
			{ categoryMode: 'chosen', chosen: picked(1), custom: customs(2) },
			{ chosen: ['animal', 'animal'] },
			{ chosen: ['board_game'] },
			{ chosen: 'animal' },
			{ chosen: [3] },
			// The host's own categories, in any mode.
			{ custom: customs(custom.max + 1) },
			{ custom: [named(min - 1)] },
			{ custom: [named(max + 1)] },
			{ custom: ['Pizza', 'see https://example.com'] },
			{ custom: ['www.example.com'] },
			{ custom: ['@luna'] },
			{ custom: ['1234'] },
			{ custom: ['   '] },
			{ custom: 'Pizza' },
			{ custom: [3] },
			{ changeEachRound: 'yes' },
			{ letters: 'hard' },
			{ letters: 'custom' },
			{ letters: 'custom', customLetters: 'ABCMÑ'.slice(0, customLetters.min - 1) },
			{ letters: 'custom', customLetters: 'ABCMA' },
			{ letters: 'custom', customLetters: 'ABCM1' },
			{ letters: 'custom', customLetters: 'ABC M' },
			{ customLetters: 'ÁB' },
			{ customLetters: 3 },
			{ writeSec: 45 },
			{ writeSec: 0 },
			{ bastaMode: 'some' },
			{ responsibleBasta: 'yes' },
			{ bonus: 1 },
			{ timeScale: 3 },
			{ gamer: 'yes' },
			{ ...held, rounds: '3' },
		];
		for (const options of outside) {
			expect(
				selectTuttiFrutti(options as Partial<TuttiFruttiOptions>),
				JSON.stringify(options),
			).toBeNull();
		}
	});

	it('sends only the options the contract defines', () => {
		const extra = { rounds: 4, confetti: true } as Partial<TuttiFruttiOptions>;
		expect(sent(extra)).toEqual({ rounds: 4 });
	});
});
