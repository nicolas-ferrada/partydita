import { GAME_OVER_PHASE, openAwards } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { offersAgain, playedAgain } from './again';

const NIGHT = { played: 2, since: null, awardsFrom: 5 } as const;

describe('offersAgain', () => {
	it('offers it for a game the room picks, through the night', () => {
		expect(offersAgain({}, { session: NIGHT })).toBe(true);
		expect(offersAgain({}, { session: { ...NIGHT, final: false } })).toBe(true);
	});

	it('never offers it in the night’s final, whose end opens the awards', () => {
		expect(offersAgain({}, { session: { ...NIGHT, final: true } })).toBe(false);
	});

	it('never offers it for a game the room starts with an action of its own', () => {
		const opens = { action: openAwards, waitsForNight: true };
		expect(offersAgain({ opens }, { session: NIGHT })).toBe(false);
	});
});

describe('playedAgain', () => {
	it('tells the same game started again from its podium', () => {
		expect(playedAgain(GAME_OVER_PHASE, 'role_reveal')).toBe(true);
	});

	it('tells nothing while the game runs, stays at its podium or ends', () => {
		expect(playedAgain('role_reveal', 'clues')).toBe(false);
		expect(playedAgain('clues', GAME_OVER_PHASE)).toBe(false);
		expect(playedAgain(GAME_OVER_PHASE, GAME_OVER_PHASE)).toBe(false);
		expect(playedAgain(GAME_OVER_PHASE, undefined)).toBe(false);
		expect(playedAgain(undefined, 'role_reveal')).toBe(false);
	});
});
