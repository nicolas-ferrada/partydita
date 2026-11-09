import { describe, expect, it } from 'vitest';
import { translatorOf } from './fixtures';
import { refusalOf, sayRefusal } from './refusals';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

describe('a refusal', () => {
	it('says why in the game’s words, by its code', () => {
		expect(sayRefusal(t, refusalOf('not_host'))).toBe(en['refused.notHost']);
		expect(sayRefusal(t, refusalOf('no_game'))).toBe(en['refused.noGame']);
		expect(sayRefusal(t, refusalOf('bad_guess'))).toBe(en['refused.badGuess']);
		expect(sayRefusal(t, refusalOf('blocked_word'))).toBe(en['refused.blockedWord']);
	});

	it('says any other went wrong, with its code, as the production client does', () => {
		expect(sayRefusal(t, refusalOf('not_in_game'))).toBe('Something went wrong (not_in_game)');
		expect(sayRefusal(t, refusalOf('constructor'))).toBe('Something went wrong (constructor)');
		expect(sayRefusal(translatorOf(es), refusalOf('a_newer_code'))).toBe(
			'Algo falló (a_newer_code)',
		);
	});
});
