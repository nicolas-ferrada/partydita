import { translator } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { gameRefusalOf, sayGameRefusal, type GameRefusal } from './refusals';

// A game's own refusals, by its codes: one of its own, and one every game says alike that this game
// says its own way.
const OWN = { too_early: 'tooEarly', spectator: 'watchingThis' } as const;
type Own = (typeof OWN)[keyof typeof OWN];

const refusalOf = (code: string): GameRefusal<Own> => gameRefusalOf(OWN, code);

const say = (locale: 'en' | 'es', refusal: GameRefusal<Own>): string =>
	sayGameRefusal(translator(locale), refusal, (text) => `The game says ${text}.`);

/** The codes every game says alike, besides one that went wrong. */
const SHARED = ['not_in_game', 'not_host', 'rate_limited', 'spectator', 'no_game', 'public_room'];

describe('gameRefusalOf', () => {
	it('says one of the game’s own codes in the game’s own words', () => {
		expect(refusalOf('too_early')).toEqual({ kind: 'own', text: 'tooEarly' });
	});

	it('says the codes every game says alike in game-kit’s words', () => {
		for (const code of ['not_in_game', 'not_host', 'rate_limited', 'no_game', 'public_room'])
			expect(refusalOf(code).kind, code).toBe('shared');
	});

	it('says one of those the game’s own way, where the game has its own words for it', () => {
		expect(refusalOf('spectator')).toEqual({ kind: 'own', text: 'watchingThis' });
		expect(gameRefusalOf({}, 'spectator').kind).toBe('shared');
	});

	it('takes any other code, as one this app doesn’t know, or one of Object’s own names, as unexpected', () => {
		for (const code of ['a_newer_code', 'constructor', '__proto__', 'toString'])
			expect(refusalOf(code), code).toEqual({ kind: 'unexpected', code });
	});
});

describe('sayGameRefusal', () => {
	it('says the game’s own text as the game says it', () => {
		expect(say('en', refusalOf('too_early'))).toBe('The game says tooEarly.');
	});

	it('says each refusal every game says alike in its own words, in each language', () => {
		for (const locale of ['en', 'es'] as const) {
			const said = SHARED.map((code) => say(locale, gameRefusalOf({}, code)));
			expect(new Set(said).size, locale).toBe(SHARED.length);
			for (const text of said) expect(text, locale).not.toMatch(/[{}]|kit\./);
		}
	});

	it('says these as the games said them', () => {
		const said = (code: string): string => say('en', gameRefusalOf({}, code));
		expect(said('not_in_game')).toBe('You don’t have a seat in this game.');
		expect(said('not_host')).toBe('Only the host can do that.');
		expect(said('rate_limited')).toBe('Too fast. Wait a moment, then try again.');
		expect(said('spectator')).toBe('You’re watching this round.');
		expect(said('no_game')).toBe('The game is over.');
	});

	it('says a public room moves its game on by itself, with no host, in every language', () => {
		const said = (locale: 'en' | 'es' | 'pt'): string =>
			sayGameRefusal(translator(locale), gameRefusalOf({}, 'public_room'), () => '');
		expect(said('en')).toBe(
			'In public rooms the game moves on by itself, each turn on its own clock.',
		);
		expect(said('es')).toBe(
			'En las salas públicas el juego avanza solo, cada turno con su tiempo.',
		);
		expect(said('pt')).toBe('Nas salas públicas o jogo avança sozinho, cada turno no seu tempo.');
	});

	it('says any other went wrong, with its code, as the production client does', () => {
		expect(say('en', refusalOf('a_newer_code'))).toBe('Something went wrong (a_newer_code)');
		expect(say('es', refusalOf('constructor'))).toBe('Algo falló (constructor)');
	});
});
