// The player's own achievements drawn to HTML as rows, in English and Spanish, as the production
// client's profile lists them: how many are done, of how many; each group under its heading, in the
// groups' order, each taking the focus; and each row's icon, yellow once done, its name, which a
// screen reader hears with whether it's unlocked, its hint, and how far along it is while it isn't
// done, where its goal is more than once, faint until it's done. One this app doesn't know comes
// last, as a new one.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { ACHIEVEMENTS, type Achievement } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { GAMES, listedGames } from '../gameHost/registry';
import AchievementList from './AchievementList.svelte';
import { achievementIcon } from './achievementIcons';
import type { ShownAchievement } from './achievements';

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });
const GAMES_LISTED = listedGames(GAMES);

/** Every achievement, as the profile gives them: the first three done, the rest on their way. */
const PROFILE: readonly Achievement[] = ACHIEVEMENTS.map(({ id, goal }, index) => ({
	id,
	done: index < 3,
	progress: index < 3 ? goal : Math.min(3, goal - 1),
	goal,
}));

function draw(achievements: readonly ShownAchievement[], locale: Locale = 'en'): string {
	return render(AchievementList, {
		props: { i18n: i18nIn(locale), games: GAMES, achievements },
	}).body.replace(/<!--.*?-->/gs, '');
}

/** What the element with `name` among its classes says, where it holds text alone. */
const textOf = (html: string, name: string): string | undefined =>
	new RegExp(`class="${name}(?:\\s[^"]*)?"[^>]*>([^<]*)<`).exec(html)?.[1]?.trim();

/** A row as it reads: whether it's done, its icon's achievement, name, what a reader hears, hint and progress. */
function readRows(html: string) {
	return [...html.matchAll(/<li class="([^"]*)"[^>]*>([\s\S]*?)<\/li>/g)].map(
		([, classes, row]) => ({
			done: (classes ?? '').split(/\s/).includes('done'),
			icon: /<path d="([^"]*)"/.exec(row ?? '')?.[1],
			name: /class="name[^"]*" aria-hidden="true">([^<]*)</.exec(row ?? '')?.[1],
			heard: textOf(row ?? '', 'hidden'),
			hint: textOf(row ?? '', 'hint'),
			progress: textOf(row ?? '', 'progress'),
		}),
	);
}

const headingsOf = (html: string): string[] =>
	[...html.matchAll(/<h4[^>]*>([^<]*)<\/h4>/g)].map(([, heading]) => heading ?? '');

describe.each(LOCALES)('the achievements’ rows, in %s', (locale) => {
	const t = translator(locale);

	it('say how many are done, of every one in the list', () => {
		const html = draw(PROFILE, locale);
		expect(/<h3[^>]*>([^<]*)<\/h3>/.exec(html)?.[1]).toBe(
			t('achievements.title', { done: 3, total: ACHIEVEMENTS.length }),
		);
		expect(html).toMatch(/<section[^>]*aria-labelledby="([^"]+)"[\s\S]*<h3 id="\1"/);
	});

	it('come in groups, under their headings: the whole pack, each game by its name, the Daily Trivia', () => {
		const name = (id: string) => GAMES_LISTED.find((game) => game.id === id)?.entry.name[locale];
		expect(headingsOf(draw(PROFILE, locale))).toEqual([
			t('achievements.group.pack'),
			name('shuffle'),
			name('impostor'),
			name('tutti_frutti'),
			name('rate'),
			name('dilemma'),
			name('hidden_word'),
			name('quiz'),
			name('twenty_one'),
			t('achievements.group.daily'),
		]);
	});

	it('draw each with its icon, name and hint, yellow and whole once done, faint with its progress until then', () => {
		const rows = readRows(draw(PROFILE, locale));
		expect(rows).toHaveLength(ACHIEVEMENTS.length);
		for (const achievement of PROFILE) {
			const name = t(`achievements.${achievement.id as (typeof ACHIEVEMENTS)[number]['id']}.name`);
			const row = rows.find((each) => each.name === name);
			expect(row, achievement.id).toEqual({
				done: achievement.done,
				icon: achievementIcon(achievement.id),
				name,
				heard: t(achievement.done ? 'achievements.unlocked' : 'achievements.locked', { name }),
				hint: t(`achievements.${achievement.id as (typeof ACHIEVEMENTS)[number]['id']}.hint`),
				progress:
					!achievement.done && achievement.goal > 1
						? t('achievements.progress', { progress: achievement.progress, goal: achievement.goal })
						: undefined,
			});
		}
	});

	it('show the progress while one isn’t done, and none once done or for a goal of once', () => {
		const rows = readRows(
			draw(
				[
					{ id: 'couch_legend', done: false, progress: 150, goal: 200 },
					{ id: 'first_game', done: false, progress: 0, goal: 1 },
					{ id: 'faithful', done: true, progress: 50, goal: 50 },
				],
				locale,
			),
		);
		// In the whole pack's order: the first game, faithful, then the couch legend.
		expect(rows.map(({ progress }) => progress)).toEqual([
			undefined,
			undefined,
			t('achievements.progress', { progress: 150, goal: 200 }),
		]);
	});

	it('let each group take the focus, named by its heading, so that a d-pad brings it into view', () => {
		const html = draw(PROFILE, locale);
		const groups = [
			...html.matchAll(
				/<div class="group[^"]*" role="group" aria-labelledby="([^"]+)" tabindex="0">\s*<h4 id="([^"]+)"[^>]*>([^<]*)</g,
			),
		];
		expect(groups.map(([, labelledBy, id]) => labelledBy === id)).toEqual(
			headingsOf(html).map(() => true),
		);
		expect(groups.map(([, , , heading]) => heading)).toEqual(headingsOf(html));
	});

	it('put one this app doesn’t know last, as a new one with the trophy and no hint', () => {
		const html = draw([{ id: 'newer_one', done: true, progress: 1, goal: 1 }, ...PROFILE], locale);
		expect(headingsOf(html).at(-1)).toBe(t('achievements.group.more'));
		const last = readRows(html).at(-1);
		expect(last).toEqual({
			done: true,
			icon: achievementIcon('newer_one'),
			name: t('achievements.unknown'),
			heard: t('achievements.unlocked', { name: t('achievements.unknown') }),
			hint: undefined,
			progress: undefined,
		});
		expect(/<h3[^>]*>([^<]*)<\/h3>/.exec(html)?.[1]).toBe(
			t('achievements.title', { done: 4, total: ACHIEVEMENTS.length + 1 }),
		);
	});
});
