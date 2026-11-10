// What each achievement says, in every language the app ships: a name and a hint for every one the
// protocol lists, the hint naming the goal the API documents wherever it names how many it takes,
// and the generic name and no hint for one this app doesn't know; and each group's heading.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { ACHIEVEMENTS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { GAMES, listedGames } from '../gameHost/registry';
import { achievementGroupTitle, achievementHint, achievementName } from './achievementTexts';

const GAMES_LISTED = listedGames(GAMES);

/** The whole numbers a text writes, its thousands grouped or not, with the games' names left out. */
function numbersIn(text: string, locale: Locale): number[] {
	const left = GAMES_LISTED.reduce(
		(rest, { entry }) => rest.split(entry.name[locale]).join(' '),
		text,
	);
	return [...left.matchAll(/\d+(?:[.,\s]\d{3})*/gu)].map(([written]) =>
		Number(written.replace(/\D/g, '')),
	);
}

describe.each(LOCALES)('in %s', (locale) => {
	const t = translator(locale);

	it('names every achievement the protocol lists, each its own name, and gives each a hint', () => {
		const names = ACHIEVEMENTS.map(({ id }) => achievementName(t, id));
		for (const [index, { id }] of ACHIEVEMENTS.entries()) {
			expect(names[index]?.trim(), id).not.toBe('');
			expect(names[index], id).not.toContain('achievements.');
			const hint = achievementHint(t, id);
			expect(hint?.trim(), id).toBeTruthy();
			expect(hint, id).not.toContain('achievements.');
			expect(hint, id).not.toBe(names[index]);
		}
		expect(new Set(names).size).toBe(ACHIEVEMENTS.length);
	});

	it('names in each hint that counts how many it takes the goal the protocol lists for it, and no other count', () => {
		const numbers = new Intl.NumberFormat(locale);
		for (const { id, goal } of ACHIEVEMENTS) {
			// A goal of once takes no count: a number in its hint is a condition, as Trivia's
			// questions in a perfect game.
			if (goal === 1) continue;
			const hint = achievementHint(t, id) ?? '';
			expect(hint, id).toContain(numbers.format(goal));
			expect(numbersIn(hint, locale), id).toEqual([goal]);
		}
	});

	it('names one this app doesn’t know as a new one, with no hint', () => {
		expect(achievementName(t, 'newer_one')).toBe(t('achievements.unknown'));
		expect(achievementHint(t, 'newer_one')).toBeNull();
		expect(achievementName(t, '')).toBe(t('achievements.unknown'));
	});

	it('heads each group: the whole pack, each game by its name, the Daily Trivia, and the rest', () => {
		const title = (group: Parameters<typeof achievementGroupTitle>[3]) =>
			achievementGroupTitle(t, locale, GAMES_LISTED, group);
		expect(title('pack')).toBe(t('achievements.group.pack'));
		expect(title('daily')).toBe(t('achievements.group.daily'));
		for (const { id, entry } of GAMES_LISTED) expect(title(id)).toBe(entry.name[locale]);
		expect(title(null)).toBe(t('achievements.group.more'));
		expect(achievementGroupTitle(t, locale, [], 'quiz')).toBe(t('achievements.group.more'));
	});
});
