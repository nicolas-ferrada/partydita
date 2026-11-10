// The level line, "Level 7 · Silver", in both languages: the level as the server sent it, and the
// name of its rank by the ranks the API documents, each rank from its first level to its last.
import { LOCALES, translator } from '@partydita/core';
import { RANKS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { levelLine, rankName } from './level';

const en = { t: translator('en') };

describe('the level line', () => {
	it('names the level and its rank, as the production client', () => {
		expect(levelLine(en, 7)).toBe('Level 7 · Silver');
		expect(levelLine(en, 1)).toBe('Level 1 · Bronze');
		expect(levelLine(en, 20)).toBe('Level 20 · Diamond');
	});

	it.each(LOCALES)('names each rank from its first level to its last in %s', (locale) => {
		const i18n = { t: translator(locale) };
		const lines = (level: number, rank: (typeof RANKS)[number]['rank']) =>
			i18n.t('profile.level', { level, rank: rankName(i18n, rank) });
		RANKS.forEach(({ rank, from }, index) => {
			const next = RANKS[index + 1];
			expect(levelLine(i18n, from), `${rank} from ${from}`).toBe(lines(from, rank));
			const last = next === undefined ? from + 80 : next.from - 1;
			expect(levelLine(i18n, last), `${rank} to ${last}`).toBe(lines(last, rank));
		});
	});

	it.each(LOCALES)('gives every rank a name of its own in %s', (locale) => {
		const i18n = { t: translator(locale) };
		const names = RANKS.map(({ rank }) => rankName(i18n, rank));
		expect(new Set(names).size).toBe(RANKS.length);
		for (const name of names) expect(name.trim()).not.toBe('');
	});

	it('says the ranks in Spanish from its own texts, not the English ones', () => {
		const es = { t: translator('es') };
		for (const { rank, from } of RANKS) {
			expect(rankName(es, rank)).not.toBe(rankName(en, rank));
			expect(levelLine(es, from)).toBe(
				es.t('profile.level', { level: from, rank: es.t(`profile.rank.${rank}`) }),
			);
		}
	});

	it('writes the level in the language’s number format', () => {
		expect(levelLine(en, 1200)).toBe('Level 1,200 · Diamond');
		expect(levelLine({ t: translator('es') }, 12000)).toContain('12.000');
	});
});
