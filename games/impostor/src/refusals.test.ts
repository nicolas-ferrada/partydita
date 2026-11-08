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
	STALE_ERROR_CODES,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { englishOf } from './fixtures';
import { isStale, refusalOf, sayRefusal } from './refusals';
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
			const text = refusalOf(code);
			expect(en[text], code).toBeDefined();
			expect(text === 'refused.unexpected', code).toBe(UNEXPECTED.includes(code));
		}
	});

	it('takes a code it doesn’t know, or one of Object’s own names, as unexpected', () => {
		expect(refusalOf('a_newer_code')).toBe('refused.unexpected');
		expect(refusalOf('constructor')).toBe('refused.unexpected');
	});
});

describe('isStale', () => {
	it('tells the codes that say an action came too late', () => {
		for (const code of STALE_ERROR_CODES) expect(isStale(code)).toBe(true);
		expect(isStale('wrong_phase')).toBe(false);
	});
});

describe('sayRefusal', () => {
	const t = englishOf(en);

	it('says a clue too long with the words a clue takes, as the contract says them', () => {
		expect(sayRefusal(t, 'refused.clueTooLong')).toBe(
			`Too long: ${IMPOSTOR_CLUE_WORDS} words at most.`,
		);
		expect(sayRefusal(t, 'refused.clueRepeated')).toBe(en['refused.clueRepeated']);
	});
});
