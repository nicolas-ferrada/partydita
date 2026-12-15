// The line one who watches reads where a game's controls would be: the game's own on its own, and as
// a round of a match, only that they watch, in every language the app ships.
import { LOCALES, translator } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { watchingLineOf } from './watching';

const OWN = 'You’re watching this one: you play from the next question';

describe('watchingLineOf', () => {
	it('is the game’s own line, which says when they play, on its own', () => {
		for (const locale of LOCALES) {
			expect(watchingLineOf({ asRound: false }, OWN, translator(locale)), locale).toBe(OWN);
		}
	});

	it('says only that they watch as a round of a match, in the table’s words, in each language', () => {
		for (const locale of LOCALES) {
			const kit = translator(locale);
			const line = watchingLineOf({ asRound: true }, OWN, kit);
			expect(line, locale).toBe(kit('table.watching'));
			expect(line, locale).not.toBe(OWN);
		}
		expect(watchingLineOf({ asRound: true }, OWN, translator('es'))).toBe('Estás mirando');
	});
});
