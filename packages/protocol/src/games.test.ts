import { describe, expect, it } from 'vitest';
import { isErrorCode } from './errors';
import { GAME_IDS, readGameId, STALE_ERROR_CODES, type GameId } from './games';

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

describe('STALE_ERROR_CODES', () => {
	it('take the game’s own code and the room’s alike', () => {
		expect(isErrorCode(STALE_ERROR_CODES, 'stale')).toBe(true);
		expect(isErrorCode(STALE_ERROR_CODES, 'stale_action')).toBe(true);
		expect(isErrorCode(STALE_ERROR_CODES, 'wrong_phase')).toBe(false);
	});
});
