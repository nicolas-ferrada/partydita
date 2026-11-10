// A player's achievements drawn to HTML as a card's tiles, in English and Spanish, as the production
// client's card shows them: how many are done, of how many; each group under its heading, every
// documented achievement once and one this app doesn't know last; each tile's icon and name, faint
// until done, its progress where given, and what a screen reader hears of it. A tile with a hint is
// a button, whose press a tap, a click, Enter, Space and a controller's A all make, that shows its
// hint in its group's place under the tiles, hidden until then (which one shows: `tileHint.ts`).
import { LOCALES, translator, type Locale } from '@partydita/core';
import { ACHIEVEMENTS, type AchievementId } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { GAMES, listedGames } from '../gameHost/registry';
import AchievementGrid from './AchievementGrid.svelte';
import { achievementIcon } from './achievementIcons';
import { cardAchievements, type ShownAchievement } from './achievements';

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });
const GAMES_LISTED = listedGames(GAMES);

/** A card that names two documented achievements and one this app doesn't know. */
const CARD = cardAchievements(['detective', 'steady', 'newer_one']);

function draw(achievements: readonly ShownAchievement[], locale: Locale = 'en'): string {
	return render(AchievementGrid, {
		props: { i18n: i18nIn(locale), games: GAMES_LISTED, achievements },
	}).body.replace(/<!--.*?-->/gs, '');
}

/** What the element with `name` among its classes says, where it holds text alone. */
const textOf = (html: string, name: string): string | undefined =>
	new RegExp(`class="${name}(?:\\s[^"]*)?"[^>]*>([^<]*)<`).exec(html)?.[1]?.trim();

/** An attribute of the first tag in `html`. */
const attributeOf = (html: string, name: string): string | undefined =>
	new RegExp(`^<[^>]*\\s${name}="([^"]*)"`).exec(html)?.[1];

/** Each tile as it reads, in order, with the hint its button's description names. */
function readTiles(html: string) {
	return [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, inner = '']) => {
		const tile = inner.trim();
		const described = attributeOf(tile, 'aria-describedby');
		return {
			button: tile.startsWith('<button type="button"'),
			done: (attributeOf(tile, 'class') ?? '').split(/\s/).includes('done'),
			icon: /<path d="([^"]*)"/.exec(tile)?.[1],
			name: /class="name[^"]*" aria-hidden="true">([^<]*)</.exec(tile)?.[1],
			heard: textOf(tile, 'hidden'),
			progress: textOf(tile, 'progress'),
			expanded: attributeOf(tile, 'aria-expanded'),
			controls: attributeOf(tile, 'aria-controls'),
			description:
				described === undefined
					? undefined
					: new RegExp(`<span id="${described}" hidden(?:="")?>([^<]*)<`).exec(tile)?.[1],
		};
	});
}

/** Each group's place for a hint under its tiles: its id, whether it's hidden, and what it says. */
const hintPlacesOf = (html: string) =>
	[...html.matchAll(/<p id="([^"]+)" class="hint[^"]*"( hidden(?:="")?)?>([^<]*)<\/p>/g)].map(
		([, id, hidden, said]) => ({ id, hidden: hidden !== undefined, said }),
	);

const headingsOf = (html: string): string[] =>
	[...html.matchAll(/<h4[^>]*>([^<]*)<\/h4>/g)].map(([, heading]) => heading ?? '');

describe.each(LOCALES)('the achievements’ tiles, in %s', (locale) => {
	const t = translator(locale);
	const nameOf = (id: AchievementId) => t(`achievements.${id}.name`);

	it('say how many the card names, of every one it lists', () => {
		expect(/<h3[^>]*>([^<]*)<\/h3>/.exec(draw(CARD, locale))?.[1]).toBe(
			t('achievements.title', { done: 3, total: ACHIEVEMENTS.length + 1 }),
		);
	});

	it('list every documented achievement once, by group, then one the card names that this app doesn’t know', () => {
		const html = draw(CARD, locale);
		const tiles = readTiles(html);
		expect(tiles).toHaveLength(ACHIEVEMENTS.length + 1);
		expect(
			tiles
				.slice(0, -1)
				.map(({ name }) => name)
				.sort(),
		).toEqual(ACHIEVEMENTS.map(({ id }) => nameOf(id)).sort());
		expect(tiles.at(-1)?.name).toBe(t('achievements.unknown'));
		expect(headingsOf(html)[0]).toBe(t('achievements.group.pack'));
		expect(headingsOf(html).at(-1)).toBe(t('achievements.group.more'));
		expect(headingsOf(html)).toHaveLength(11);
	});

	it('draw each as a button with its icon and name, whole once done and faint until then, which a reader hears with whether it’s unlocked, then its hint', () => {
		const tiles = readTiles(draw(CARD, locale));
		for (const { id } of ACHIEVEMENTS) {
			const name = nameOf(id);
			const tile = tiles.find((each) => each.name === name);
			const done = id === 'detective' || id === 'steady';
			expect(tile, id).toMatchObject({
				button: true,
				done,
				icon: achievementIcon(id),
				heard: t(done ? 'achievements.unlocked' : 'achievements.locked', { name }),
				progress: undefined,
				expanded: 'false',
				description: t(`achievements.${id}.hint`),
			});
		}
	});

	it('give each group one place for a hint under its tiles, hidden until a press, which its tiles’ buttons control', () => {
		const html = draw(CARD, locale);
		const places = hintPlacesOf(html);
		expect(places).toHaveLength(headingsOf(html).length);
		for (const place of places) expect(place).toEqual({ id: place.id, hidden: true, said: '' });
		const buttons = readTiles(html).filter(({ button }) => button);
		const ids = new Set(places.map(({ id }) => id));
		for (const tile of buttons) expect(ids.has(tile.controls ?? ''), tile.name).toBe(true);
		// Each group's tiles share its place, and no other group's.
		const pack = buttons.find(({ name }) => name === nameOf('first_game'))?.controls;
		expect(buttons.find(({ name }) => name === nameOf('faithful'))?.controls).toBe(pack);
		expect(buttons.find(({ name }) => name === nameOf('detective'))?.controls).not.toBe(pack);
	});

	it('draw one this app doesn’t know as a tile with the trophy and no hint, which takes no press', () => {
		expect(readTiles(draw(CARD, locale)).at(-1)).toEqual({
			button: false,
			done: true,
			icon: achievementIcon('newer_one'),
			name: t('achievements.unknown'),
			heard: t('achievements.unlocked', { name: t('achievements.unknown') }),
			progress: undefined,
			expanded: undefined,
			controls: undefined,
			description: undefined,
		});
	});

	it('show how far along one is where that’s given, while it isn’t done', () => {
		const tiles = readTiles(
			draw(
				[
					{ id: 'faithful', done: false, progress: 3, goal: 50 },
					{ id: 'first_game', done: true, progress: 1, goal: 1 },
				],
				locale,
			),
		);
		expect(tiles.map(({ progress }) => progress)).toEqual([
			undefined,
			t('achievements.progress', { progress: 3, goal: 50 }),
		]);
	});
});
