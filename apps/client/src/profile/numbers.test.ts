// A profile's numbers, as its pieces say them: how many games and wins, the favorite game and a
// game's own line, each with its singular, in both languages and their number format; and a game's
// name by the registry, or "Another game" for one this app doesn't have; and its color, its tile's.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { describe, expect, it } from 'vitest';
import { fakeCard } from '../gameHost/fakeCard';
import type { GameRegistry } from '../gameHost/registry';
import { favoriteLine, gameColor, gameLine, gamesLine, gameTitle } from './numbers';

const i18nIn = (locale: Locale): Pick<I18n, 'locale' | 't'> => ({ locale, t: translator(locale) });
const en = i18nIn('en');
const es = i18nIn('es');

/**
 * Fake games, by the names the registry gives them: one whose best is its points, and one whose best
 * says how far the player got, as ¡Cambio!'s.
 */
const GAMES: GameRegistry = {
	quiz: {
		name: { en: 'Quick questions', es: '[es] Quick questions', pt: '[pt] Quick questions' },
		card: fakeCard(),
		load: () => new Promise(() => {}),
		available: true,
	},
	cambio: {
		name: { en: 'Switch it', es: '[es] Switch it', pt: '[pt] Switch it' },
		card: fakeCard(),
		load: () => new Promise(() => {}),
		available: true,
		best: 'reached',
	},
};

describe('how many games and wins', () => {
	it('says them as the production client, with their singulars', () => {
		expect(gamesLine(en, 12, 3)).toBe('12 games · 3 won');
		expect(gamesLine(en, 1, 1)).toBe('1 game · 1 won');
		expect(gamesLine(en, 1, 0)).toBe('1 game · 0 won');
		expect(gamesLine(en, 0, 0)).toBe('0 games · 0 won');
	});

	it('says them in Spanish from its own texts, the singulars apart', () => {
		expect(gamesLine(es, 12, 3)).toBe(
			`${es.t('profile.games', { count: 12 })} · ${es.t('profile.won', { count: 3 })}`,
		);
		expect(gamesLine(es, 1, 1)).toBe(`${es.t('profile.gamesOne')} · ${es.t('profile.wonOne')}`);
		expect(es.t('profile.gamesOne')).not.toBe(es.t('profile.games', { count: 1 }));
		expect(es.t('profile.wonOne')).not.toBe(es.t('profile.won', { count: 1 }));
		expect(es.t('profile.games', { count: 12 })).not.toBe(en.t('profile.games', { count: 12 }));
	});

	it.each(LOCALES)('writes them in the language’s number format in %s', (locale) => {
		const i18n = i18nIn(locale);
		expect(gamesLine(i18n, 12710, 1500)).toContain(locale === 'en' ? '12,710' : '12.710');
	});
});

describe('the favorite game', () => {
	it('names it by the registry', () => {
		expect(favoriteLine(en, GAMES, 'quiz')).toBe('Favorite: Quick questions');
		expect(favoriteLine(es, GAMES, 'quiz')).toBe(
			es.t('profile.favorite', { game: '[es] Quick questions' }),
		);
	});

	it('says nothing where there’s none', () => {
		expect(favoriteLine(en, GAMES, null)).toBeUndefined();
	});

	it('names one this app doesn’t have as another game', () => {
		expect(favoriteLine(en, GAMES, 'karaoke')).toBe('Favorite: Another game');
	});
});

describe('a game’s name', () => {
	it.each(LOCALES)('is the registry’s in %s', (locale) => {
		expect(gameTitle(i18nIn(locale), GAMES, 'quiz')).toBe(GAMES.quiz?.name[locale]);
	});

	it('is "Another game" for one this app doesn’t have, as a newer server’s', () => {
		expect(gameTitle(en, GAMES, 'karaoke')).toBe('Another game');
		expect(gameTitle(en, GAMES, 'impostor')).toBe('Another game');
		expect(gameTitle(es, GAMES, 'karaoke')).toBe(es.t('profile.anotherGame'));
		expect(es.t('profile.anotherGame')).not.toBe(en.t('profile.anotherGame'));
	});
});

describe('a game’s line', () => {
	it('says how many played and won, and the best score, as the server sent them', () => {
		expect(gameLine(en, GAMES, { game: 'quiz', played: 3, won: 1, best: 2710 })).toBe(
			'3 played · 1 won · best 2,710',
		);
		expect(gameLine(en, GAMES, { game: 'quiz', played: 1, won: 0, best: 0 })).toBe(
			'1 played · 0 won · best 0',
		);
	});

	it('says it in Spanish from its own texts, the singulars apart', () => {
		expect(gameLine(es, GAMES, { game: 'quiz', played: 3, won: 1, best: 2710 })).toBe(
			[
				es.t('profile.played', { count: 3 }),
				es.t('profile.wonOne'),
				es.t('profile.best', { points: 2710 }),
			].join(' · '),
		);
		expect(gameLine(es, GAMES, { game: 'quiz', played: 1, won: 2, best: 5 })).toBe(
			[
				es.t('profile.playedOne'),
				es.t('profile.won', { count: 2 }),
				es.t('profile.best', { points: 5 }),
			].join(' · '),
		);
		expect(es.t('profile.playedOne')).not.toBe(es.t('profile.played', { count: 1 }));
	});

	it('writes the best score in the language’s number format', () => {
		expect(gameLine(es, GAMES, { game: 'quiz', played: 3, won: 1, best: 12710 })).toContain(
			'12.710',
		);
	});

	it('says the best of a game whose score says how far the player got as the microgame they reached', () => {
		expect(gameLine(en, GAMES, { game: 'cambio', played: 4, won: 1, best: 21_004 })).toBe(
			'4 played · 1 won · best: microgame 21',
		);
		for (const locale of LOCALES) {
			const i18n = i18nIn(locale);
			const line = gameLine(i18n, GAMES, { game: 'cambio', played: 2, won: 0, best: 9_999 });
			expect(line, locale).toContain(i18n.t('profile.bestReached', { count: 9 }));
			expect(line, locale).not.toContain(i18n.t('profile.best', { points: 9_999 }));
		}
	});

	it('says a game this app doesn’t have’s best as its points', () => {
		expect(gameLine(en, GAMES, { game: 'karaoke', played: 1, won: 0, best: 21_004 })).toBe(
			'1 played · 0 won · best 21,004',
		);
	});
});

describe('a game’s color', () => {
	it('is its tile’s in the registry, and none for a game this app doesn’t have', () => {
		expect(gameColor(GAMES, 'quiz')).toBe(fakeCard().color);
		expect(gameColor(GAMES, 'impostor')).toBeUndefined();
		expect(gameColor(GAMES, 'newer_game')).toBeUndefined();
	});
});
