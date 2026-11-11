import { describe, expect, it } from 'vitest';
import {
	IMPOSTOR_AUTO,
	IMPOSTOR_AUTO_ROUNDS,
	IMPOSTOR_CATEGORIES,
	IMPOSTOR_PRESETS,
	IMPOSTOR_RANGES,
	IMPOSTOR_REGIONS,
	readImpostorOptions,
	selectImpostor,
	type ImpostorOptions,
} from './impostorOptions';
import { ProtocolError } from './parse';
import { SELECT_GAME_ERROR_CODES } from './roomActions';

/** The options as the room holds them, defaults filled in. */
const held: ImpostorOptions = {
	category: 'mix',
	region: 'AR',
	rounds: 0,
	laps: 0,
	turnSec: 0,
	discussionSec: 0,
	voteSec: 30,
	timeScale: 1,
	hideWord: 'auto',
	gamer: false,
};

/** The options a built action sends, or null when none was built. */
const sent = (options: Partial<ImpostorOptions>) => {
	const action = selectImpostor(options);
	return action === null ? null : (action.payload as { options: unknown }).options;
};

describe('readImpostorOptions', () => {
	it('reads the options as the room holds them', () => {
		expect(readImpostorOptions(held)).toEqual(held);
	});

	it('reads a value a newer server takes, and leaves out options it doesn’t know', () => {
		const newer = { ...held, category: 'board_games', timeScale: 3, confetti: true };
		expect(readImpostorOptions(newer)).toEqual({ ...held, category: 'board_games', timeScale: 3 });
	});

	it('refuses off-shape options', () => {
		const offShape = [
			null,
			undefined,
			'mix',
			{ ...held, rounds: '2' },
			{ ...held, voteSec: undefined },
			{ ...held, hideWord: 'maybe' },
			{ ...held, gamer: 'yes' },
			{ ...held, category: null },
		];
		for (const value of offShape) expect(() => readImpostorOptions(value)).toThrow(ProtocolError);
	});
});

describe('the automatic rounds', () => {
	it('play 3, or 2 with exactly 3 seated, as the API documents them', () => {
		expect(IMPOSTOR_AUTO_ROUNDS).toEqual({ rounds: 3, fewPlayers: 3, fewRounds: 2 });
	});

	it('play counts the host could pick by hand', () => {
		const { min, max } = IMPOSTOR_RANGES.rounds;
		for (const count of [IMPOSTOR_AUTO_ROUNDS.rounds, IMPOSTOR_AUTO_ROUNDS.fewRounds]) {
			expect(count).toBeGreaterThanOrEqual(min);
			expect(count).toBeLessThanOrEqual(max);
		}
	});
});

describe('selectImpostor', () => {
	it('picks the Impostor from each preset, leaving the rest at its defaults', () => {
		expect(selectImpostor(IMPOSTOR_PRESETS.quick)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'impostor', options: { rounds: 2 } },
			errors: SELECT_GAME_ERROR_CODES,
		});
		expect(sent(IMPOSTOR_PRESETS.normal)).toEqual({ rounds: IMPOSTOR_AUTO });
		expect(sent(IMPOSTOR_PRESETS.long)).toEqual({ rounds: 5 });
	});

	it('picks it field by field, or at its defaults', () => {
		expect(sent(held)).toEqual(held);
		expect(sent({ ...IMPOSTOR_PRESETS.quick, category: 'dinosaurs', gamer: true })).toEqual({
			rounds: 2,
			category: 'dinosaurs',
			gamer: true,
		});
		expect(sent({})).toEqual({});
		expect(sent({ voteSec: undefined } as unknown as Partial<ImpostorOptions>)).toEqual({});
	});

	it('sends every value within the ranges', () => {
		const within: Partial<ImpostorOptions>[] = [
			{ rounds: 1 },
			{ rounds: 10 },
			{ laps: 3 },
			{ turnSec: 10 },
			{ turnSec: 60 },
			{ voteSec: 20 },
			{ voteSec: 60 },
			{ discussionSec: 120 },
			{ timeScale: 1.5 },
			{ hideWord: 'off' },
			{ region: '' },
			{ region: 'UK' },
			...Object.values(IMPOSTOR_REGIONS)
				.flat()
				.map((region) => ({ region })),
			...Object.values(IMPOSTOR_CATEGORIES)
				.flat()
				.map((category) => ({ category })),
		];
		for (const options of within) expect(sent(options), JSON.stringify(options)).toEqual(options);
	});

	it('never sends a value out of its range', () => {
		const { rounds, laps, turnSec, voteSec } = IMPOSTOR_RANGES;
		const outside = [
			{ rounds: rounds.max + 1 },
			{ rounds: -1 },
			{ rounds: 2.5 },
			{ rounds: Number.NaN },
			{ laps: laps.max + 1 },
			{ turnSec: turnSec.min - 1 },
			{ turnSec: turnSec.max + 1 },
			{ voteSec: voteSec.min - 1 },
			{ voteSec: voteSec.max + 1 },
			{ voteSec: IMPOSTOR_AUTO },
			{ discussionSec: 45 },
			{ timeScale: 3 },
			{ hideWord: 'maybe' },
			{ category: 'pizza' },
			{ category: '' },
			{ region: 'BR' },
			{ gamer: 'yes' },
			{ ...held, rounds: '2' },
		];
		for (const options of outside) {
			expect(
				selectImpostor(options as Partial<ImpostorOptions>),
				JSON.stringify(options),
			).toBeNull();
		}
	});

	it('sends only the options the contract defines', () => {
		const extra = { rounds: 3, confetti: true } as Partial<ImpostorOptions>;
		expect(sent(extra)).toEqual({ rounds: 3 });
	});
});
