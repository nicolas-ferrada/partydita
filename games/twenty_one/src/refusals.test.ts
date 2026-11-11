import { isLate } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from './fixtures';
import { QUIET_CODES, refusalOf, sayRefusal } from './refusals';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

describe('a refusal', () => {
	it('says one who watches is watching this hand, in the game’s own words', () => {
		expect(sayRefusal(t, kit, refusalOf('spectator'))).toBe('You’re watching this hand.');
		expect(sayRefusal(translatorOf(es), kit, refusalOf('spectator'))).toBe(
			'Estás mirando esta mano.',
		);
	});

	it('says those every game says alike in game-kit’s words', () => {
		expect(sayRefusal(t, kit, refusalOf('not_in_game'))).toBe(kit('kit.refused.notInGame'));
		expect(sayRefusal(t, kit, refusalOf('not_host'))).toBe(kit('kit.refused.notHost'));
		expect(sayRefusal(t, kit, refusalOf('rate_limited'))).toBe(kit('kit.refused.rateLimited'));
		expect(sayRefusal(t, kit, refusalOf('no_game'))).toBe(kit('kit.refused.noGame'));
	});

	it('keeps quiet, as the production client does, where the hand settled, the podium is over or the hand is done', () => {
		expect(QUIET_CODES).toEqual(['done']);
		for (const code of ['too_late', 'wrong_phase']) expect(isLate(code), code).toBe(true);
	});

	it('says any other went wrong, with its code, as the production client does', () => {
		for (const code of ['unknown_action', 'not_member', 'constructor', 'a_newer_code'])
			expect(sayRefusal(t, kit, refusalOf(code)), code).toBe(
				kit('kit.refused.unexpected', { code }),
			);
	});
});
