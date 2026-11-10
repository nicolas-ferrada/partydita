import { isStale } from '@partydita/game-kit';
import {
	ACTION_ERROR_CODES,
	END_GAME_ERROR_CODES,
	IMPOSTOR_CLUE_ERROR_CODES,
	IMPOSTOR_CLUE_WORDS,
	IMPOSTOR_DRAFT_ERROR_CODES,
	IMPOSTOR_GUESS_ERROR_CODES,
	IMPOSTOR_HOST_ERROR_CODES,
	IMPOSTOR_SUSPECT_ERROR_CODES,
	IMPOSTOR_VOTE_ERROR_CODES,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { englishOf, kit } from './fixtures';
import { refusalOf, sayOwnRefusal, sayRefusal } from './refusals';
import { en } from './texts/en';

// Codes none of the game's actions is refused with for a reason the player can act on: the room's
// own, or one only `room.advance` gets.
const UNEXPECTED = ['not_member', 'unknown_action', 'not_due'];

describe('refusalOf', () => {
	it('says why for every code the game’s actions may be refused with', () => {
		const codes = new Set<string>([
			...ACTION_ERROR_CODES,
			...END_GAME_ERROR_CODES,
			...IMPOSTOR_CLUE_ERROR_CODES,
			...IMPOSTOR_DRAFT_ERROR_CODES,
			...IMPOSTOR_GUESS_ERROR_CODES,
			...IMPOSTOR_HOST_ERROR_CODES,
			...IMPOSTOR_SUSPECT_ERROR_CODES,
			...IMPOSTOR_VOTE_ERROR_CODES,
		]);
		for (const code of codes) {
			if (isStale(code)) continue;
			const refusal = refusalOf(code);
			if (refusal.kind === 'own') expect(en[refusal.text], code).toBeDefined();
			expect(refusal.kind === 'unexpected', code).toBe(UNEXPECTED.includes(code));
		}
	});

	it('says a vote from the audience with nothing to vote on now as one that can’t be done now', () => {
		expect(refusalOf('too_late')).toEqual(refusalOf('wrong_phase'));
	});

	it('says those every game says alike in game-kit’s words', () => {
		for (const code of ['not_in_game', 'not_host', 'rate_limited', 'spectator', 'no_game'])
			expect(refusalOf(code).kind, code).toBe('shared');
	});

	it('takes a code it doesn’t know, or one of Object’s own names, as unexpected', () => {
		expect(refusalOf('a_newer_code')).toEqual({ kind: 'unexpected', code: 'a_newer_code' });
		expect(refusalOf('constructor')).toEqual({ kind: 'unexpected', code: 'constructor' });
	});
});

describe('sayRefusal', () => {
	const t = englishOf(en);

	it('says a clue too long with the words a clue takes, as the contract says them', () => {
		expect(sayRefusal(t, kit, refusalOf('clue_too_long'))).toBe(
			`Too long: ${IMPOSTOR_CLUE_WORDS} words at most.`,
		);
		expect(sayOwnRefusal(t, 'refused.clueTooLong')).toBe(
			`Too long: ${IMPOSTOR_CLUE_WORDS} words at most.`,
		);
		expect(sayRefusal(t, kit, refusalOf('clue_repeated'))).toBe(en['refused.clueRepeated']);
	});

	it('says the rest in game-kit’s words, and one that went wrong with its code', () => {
		expect(sayRefusal(t, kit, refusalOf('not_host'))).toBe(kit('kit.refused.notHost'));
		expect(sayRefusal(t, kit, refusalOf('a_newer_code'))).toBe(
			kit('kit.refused.unexpected', { code: 'a_newer_code' }),
		);
	});
});
