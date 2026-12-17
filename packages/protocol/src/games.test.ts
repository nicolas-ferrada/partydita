import { describe, expect, it } from 'vitest';
import { isErrorCode } from './errors';
import {
	GAME_IDS,
	GAME_MIN_PERSONS,
	GAME_MIN_PLAYERS,
	readGameId,
	STALE_ERROR_CODES,
	type GameId,
} from './games';

describe('GAME_IDS', () => {
	it('ends with the night’s awards, which close the night after every game it plays', () => {
		expect(GAME_IDS.at(-1)).toBe('awards');
	});
});

describe('readGameId', () => {
	it('reads each game’s id', () => {
		for (const id of GAME_IDS) expect(readGameId(id)).toBe(id);
		const impostor: GameId | null = readGameId('impostor');
		expect(impostor).toBe('impostor');
	});

	it('reads a game this app doesn’t know as unknown, never as a failure', () => {
		for (const id of ['karaoke', '', 'Impostor', 'constructor', 'toString']) {
			expect(readGameId(id)).toBeNull();
		}
	});
});

describe('GAME_MIN_PLAYERS', () => {
	it('gives each game the fewest players the API’s games table does', () => {
		expect(GAME_MIN_PLAYERS).toEqual({
			shuffle: 2,
			impostor: 3,
			tutti_frutti: 2,
			rate: 3,
			dilemma: 3,
			hidden_word: 2,
			quiz: 2,
			twenty_one: 2,
			doodle_chain: 3,
			awards: 1,
			cambio: 2,
		});
		expect(Object.keys(GAME_MIN_PLAYERS).sort()).toEqual([...GAME_IDS].sort());
	});
});

describe('GAME_MIN_PERSONS', () => {
	it('gives the persons a game needs besides its fewest players, as the API’s games table does', () => {
		expect(GAME_MIN_PERSONS).toEqual({ doodle_chain: 3 });
	});
});

describe('STALE_ERROR_CODES', () => {
	it('take the game’s own code and the room’s alike', () => {
		expect(isErrorCode(STALE_ERROR_CODES, 'stale')).toBe(true);
		expect(isErrorCode(STALE_ERROR_CODES, 'stale_action')).toBe(true);
		expect(isErrorCode(STALE_ERROR_CODES, 'wrong_phase')).toBe(false);
	});
});
