import { isLate } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from './fixtures';
import { QUIET_CODES, refusalOf, sayRefusal } from './refusals';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

describe('a refusal', () => {
	it('says why in the game’s words, by its code', () => {
		expect(sayRefusal(t, kit, refusalOf('bad_guess'), 9)).toBe(en['refused.badGuess']);
		expect(sayRefusal(t, kit, refusalOf('blocked_word'), 9)).toBe(en['refused.blockedWord']);
	});

	it('says those every game says alike in game-kit’s words', () => {
		expect(sayRefusal(t, kit, refusalOf('not_host'), 9)).toBe(kit('kit.refused.notHost'));
		expect(sayRefusal(t, kit, refusalOf('no_game'), 9)).toBe(kit('kit.refused.noGame'));
		expect(sayRefusal(t, kit, refusalOf('not_in_game'), 9)).toBe(kit('kit.refused.notInGame'));
		expect(sayRefusal(t, kit, refusalOf('rate_limited'), 9)).toBe(kit('kit.refused.rateLimited'));
		expect(sayRefusal(t, kit, refusalOf('spectator'), 9)).toBe(kit('kit.refused.watching'));
	});

	it('says how many letters the word has, from its board’s tiles, where its length was wrong', () => {
		expect(sayRefusal(t, kit, refusalOf('bad_length'), 9)).toBe('It has 9 letters');
		expect(sayRefusal(t, kit, refusalOf('bad_length'), 1)).toBe(en['refused.lengthOne']);
		expect(sayRefusal(translatorOf(es), kit, refusalOf('bad_length'), 9)).toBe('Tiene 9 letras');
	});

	it('keeps quiet, as the production client does, where the screen already shows why', () => {
		expect(QUIET_CODES).toEqual(['not_your_turn', 'already_guessed']);
		for (const code of ['too_late', 'wrong_phase']) expect(isLate(code), code).toBe(true);
	});

	it('says any other went wrong, with its code, as the production client does', () => {
		for (const code of ['constructor', 'a_newer_code'])
			expect(sayRefusal(t, kit, refusalOf(code), 9), code).toBe(
				kit('kit.refused.unexpected', { code }),
			);
	});
});
