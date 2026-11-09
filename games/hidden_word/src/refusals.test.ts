import { describe, expect, it } from 'vitest';
import { translatorOf } from './fixtures';
import { QUIET_CODES, refusalOf, sayRefusal } from './refusals';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

describe('a refusal', () => {
	it('says why in the game’s words, by its code', () => {
		expect(sayRefusal(t, refusalOf('not_host'), 9)).toBe(en['refused.notHost']);
		expect(sayRefusal(t, refusalOf('no_game'), 9)).toBe(en['refused.noGame']);
		expect(sayRefusal(t, refusalOf('bad_guess'), 9)).toBe(en['refused.badGuess']);
		expect(sayRefusal(t, refusalOf('blocked_word'), 9)).toBe(en['refused.blockedWord']);
	});

	it('says how many letters the word has, from its board’s tiles, where its length was wrong', () => {
		expect(sayRefusal(t, refusalOf('bad_length'), 9)).toBe('It has 9 letters');
		expect(sayRefusal(t, refusalOf('bad_length'), 1)).toBe(en['refused.lengthOne']);
		expect(sayRefusal(translatorOf(es), refusalOf('bad_length'), 9)).toBe('Tiene 9 letras');
	});

	it('keeps quiet, as the production client does, where the screen already shows why', () => {
		expect(QUIET_CODES).toEqual(['wrong_phase', 'not_your_turn', 'already_guessed']);
	});

	it('says any other went wrong, with its code, as the production client does', () => {
		expect(sayRefusal(t, refusalOf('not_in_game'), 9)).toBe('Something went wrong (not_in_game)');
		expect(sayRefusal(t, refusalOf('constructor'), 9)).toBe('Something went wrong (constructor)');
		expect(sayRefusal(translatorOf(es), refusalOf('a_newer_code'), 9)).toBe(
			'Algo falló (a_newer_code)',
		);
	});
});
