// A player's card drawn to HTML, in English and Spanish, as the production client's card shows
// another player: their level and rank with the founder's badge where they're one, how much they
// play and win and their favorite game, their numbers by game in the card's order, and every
// achievement as a tile, those the card names in color. Never the card's own name or avatar.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { ACHIEVEMENTS, type ProfileCard } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { GAMES } from '../gameHost/registry';
import { favoriteLine, gameLine, gamesLine, gameTitle } from './numbers';
import { levelLine } from './level';
import PlayerCard from './PlayerCard.svelte';

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

/** A founder's card, under a name and an avatar of their profile's own, not the room's. */
const CARD: ProfileCard = {
	user: {
		id: 'p-luna',
		name: 'Lunita99',
		kind: 'user',
		avatar: 'preset:fox',
		character: null,
		level: 7,
	},
	level: 7,
	founder: true,
	played: 12,
	won: 3,
	favorite: 'quiz',
	games: [
		{ game: 'quiz', played: 8, won: 2, best: 2710 },
		{ game: 'retired_game', played: 3, won: 1, best: 12 },
		{ game: 'impostor', played: 1, won: 0, best: 0 },
	],
	achievements: ['first_game', 'detective', 'newer_one'],
};

/** A new player's card: no games yet, no favorite, nothing done. */
const NEW: ProfileCard = {
	...CARD,
	level: 1,
	founder: false,
	played: 0,
	won: 0,
	favorite: null,
	games: [],
	achievements: [],
};

function draw(card: ProfileCard, locale: Locale): string {
	return render(PlayerCard, { props: { i18n: i18nIn(locale), games: GAMES, card } }).body.replace(
		/<!--.*?-->/gs,
		'',
	);
}

/** The text of every element with `name` among its classes, where it holds text alone. */
const textsOf = (html: string, name: string): string[] =>
	[...html.matchAll(new RegExp(`class="${name}(?:\\s[^"]*)?"[^>]*>([^<]*)<`, 'g'))].map(
		([, text = '']) => text.trim(),
	);

/** Each game's row under "By game": its name and its line. */
const rowsOf = (html: string) =>
	[...html.matchAll(/<li class="totals[^"]*">([\s\S]*?)<\/li>/g)].map(([, row = '']) => ({
		game: textsOf(row, 'game')[0],
		line: textsOf(row, 'line')[0],
	}));

/** How many achievement tiles it draws, and how many of them are done. */
const tilesOf = (html: string) => {
	const tiles = [...html.matchAll(/class="tile([^"]*)"/g)].map(([, classes = '']) =>
		classes.split(/\s/).includes('done'),
	);
	return { all: tiles.length, done: tiles.filter(Boolean).length };
};

describe.each(LOCALES)('a player’s card, in %s', (locale) => {
	const i18n = i18nIn(locale);
	const { t } = i18n;

	it('says their level and rank, with the founder’s badge for a founder', () => {
		const html = draw(CARD, locale);
		expect(textsOf(html, 'level')).toEqual([levelLine(i18n, 7)]);
		expect(html).toContain(t('profile.founder'));
		const fresh = draw(NEW, locale);
		expect(textsOf(fresh, 'level')).toEqual([levelLine(i18n, 1)]);
		expect(fresh).not.toContain(t('profile.founder'));
	});

	it('says how much they play and win, and their favorite game, as the server counted them', () => {
		expect(textsOf(draw(CARD, locale), 'numbers')).toEqual([
			`${gamesLine(i18n, 12, 3)} · ${favoriteLine(i18n, GAMES, 'quiz')}`,
		]);
		expect(textsOf(draw(NEW, locale), 'numbers')).toEqual([gamesLine(i18n, 0, 0)]);
	});

	it('lists their numbers by game in the card’s order, one this app doesn’t have as another game', () => {
		const html = draw(CARD, locale);
		expect(html).toContain(`>${t('profile.byGame')}</h3>`);
		expect(rowsOf(html)).toEqual(
			CARD.games.map((totals) => ({
				game: gameTitle(i18n, GAMES, totals.game),
				line: gameLine(i18n, totals),
			})),
		);
		expect(rowsOf(html)[1]?.game).toBe(t('profile.anotherGame'));
	});

	it('has no numbers by game before their first game', () => {
		const html = draw(NEW, locale);
		expect(html).not.toContain(t('profile.byGame'));
		expect(rowsOf(html)).toEqual([]);
	});

	it('shows every documented achievement once, those the card names in color, and one this app doesn’t know', () => {
		expect(tilesOf(draw(CARD, locale))).toEqual({ all: ACHIEVEMENTS.length + 1, done: 3 });
		expect(draw(CARD, locale)).toContain(
			t('achievements.title', { done: 3, total: ACHIEVEMENTS.length + 1 }),
		);
		expect(tilesOf(draw(NEW, locale))).toEqual({ all: ACHIEVEMENTS.length, done: 0 });
	});

	it('never names them, nor draws their avatar: who they are is the room’s to show', () => {
		const html = draw(CARD, locale);
		expect(html).not.toContain(CARD.user.name);
		expect(html).not.toContain('<img');
		expect(html).not.toContain(CARD.user.id);
	});
});
