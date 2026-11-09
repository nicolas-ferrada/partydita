import { ICONS } from '@partydita/game-kit';
import { AWARD_IDS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { gamesIn, translatorOf } from './fixtures';
import { AWARD_ICONS } from './icons';
import { gameOf, lookOf } from './look';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

/** The awards that tease, in pink, as the production client's: the rest are to be proud of. */
const TEASING = [
	'kamikaze',
	'dealer_hates_you',
	'random_guess',
	'framed',
	'basta_burn',
	'voided',
	'disputed',
	'no_mercy',
	'softie',
	'misread',
	'hot_air',
	'popper',
	'odd_one_out',
	'lantern',
];

/** The awards whose line says 1 its own way, as the production client's. */
const WITH_ONE = ['lucky', 'liar', 'basta_burn', 'called_it', 'popper', 'lantern', 'mvp'];

describe('lookOf', () => {
	it('gives every award the API documents its own icon, title and line, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const titles = new Set<string>();
			for (const id of AWARD_IDS) {
				const look = lookOf(t, { id, value: 7 });
				const at = `${language} ${id}`;
				expect(look.icon, at).toBe(AWARD_ICONS[id]);
				expect(look.title, at).toBe(t(`award.${id}`));
				expect(look.title, at).not.toBe(t('award.new'));
				expect(look.line, at).not.toBe(t('award.new.line', { n: 7 }));
				expect(look.line.trim(), at).not.toBe('');
				titles.add(look.title);
			}
			expect(titles.size, language).toBe(AWARD_IDS.length);
		}
		expect(new Set(AWARD_IDS.map((id) => AWARD_ICONS[id].d)).size).toBe(AWARD_IDS.length);
	});

	it('draws the MVP with the trophy and the consolation prize with the light bulb', () => {
		expect(AWARD_ICONS.mvp).toBe(ICONS.trophy);
		expect(AWARD_ICONS.lantern).toBe(ICONS.lightbulb);
	});

	it('says the production client’s English titles and lines', () => {
		const t = LANGUAGES.en;
		const said = (id: string, value: number) => {
			const { title, line } = lookOf(t, { id, value });
			return `${title} · ${line}`;
		};
		expect(said('telepath', 4)).toBe('Mind Reader · Guessed the exact number 4 times');
		expect(said('voided', 4)).toBe('Most Rejected · 4 answers rejected by the table');
		expect(said('softie', 3)).toBe('Everything’s a 10 · Gave 3 tens');
		expect(said('lucky', 1)).toBe('Lucky Charm · A 21 from the deal');
		expect(said('lucky', 3)).toBe('Lucky Charm · 21 from the deal 3 times');
		expect(said('misread', 45)).toBe('Lost in Translation · The table missed it by a mile');
		expect(said('mvp', 52)).toBe('MVP of the Night · 52 points all night');
		expect(said('lantern', 1)).toBe('Consolation Prize · Last of the night, with 1 point');
	});

	it('says the view’s number in every line that has one, and 1 its own way where the line has a way', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const id of AWARD_IDS) {
				if (id === 'fastest' || id === 'misread') continue;
				const at = `${language} ${id}`;
				expect(lookOf(t, { id, value: 37 }).line, at).toBe(t(`award.${id}.line`, { n: 37 }));
				expect(lookOf(t, { id, value: 37 }).line, at).toContain('37');
				const one = lookOf(t, { id, value: 1 }).line;
				if (WITH_ONE.includes(id)) {
					expect(one, at).toBe(t(`award.${id}.lineOne` as 'award.mvp.lineOne'));
					expect(one, at).not.toBe(t(`award.${id}.line`, { n: 1 }));
				} else {
					expect(one, at).toBe(t(`award.${id}.line`, { n: 1 }));
				}
			}
			// The line of the but the table missed most has no number.
			const misread = t('award.misread.line');
			expect(lookOf(t, { id: 'misread', value: 45 }).line, language).toBe(misread);
		}
	});

	it('says the fastest answer’s seconds with one decimal, in the language’s format', () => {
		const fastest = (t: (typeof LANGUAGES)[keyof typeof LANGUAGES], value: number) =>
			lookOf(t, { id: 'fastest', value }).line;
		const { en: english, es: spanish } = LANGUAGES;
		expect(fastest(english, 1_234)).toBe('Got it right in 1.2 seconds');
		expect(fastest(english, 1_000)).toBe('Got it right in 1.0 seconds');
		expect(fastest(english, 950)).toBe('Got it right in 1.0 seconds');
		expect(fastest(english, 1_250)).toBe('Got it right in 1.3 seconds');
		expect(fastest(english, 12_340)).toBe('Got it right in 12.3 seconds');
		expect(fastest(english, 400)).toBe('Got it right in 0.4 seconds');
		expect(fastest(spanish, 1_234)).toBe(spanish('award.fastest.line', { whole: 1, tenth: 2 }));
		expect(fastest(spanish, 1_234)).toContain('1,2');
		expect(fastest(spanish, 1_000)).toContain('1,0');
	});

	it('rings in pink the awards that tease, and in gold the rest', () => {
		for (const id of AWARD_IDS) {
			expect(lookOf(LANGUAGES.en, { id, value: 3 }).teases, id).toBe(TEASING.includes(id));
		}
	});

	it('shows an award this version doesn’t know as a new award: the trophy, in gold, with its number', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const id of ['karaoke_star', '', 'constructor', 'toString', '__proto__', 'MVP']) {
				const at = `${language} ${id}`;
				expect(lookOf(t, { id, value: 12 }), at).toEqual({
					icon: ICONS.trophy,
					teases: false,
					title: t('award.new'),
					line: t('award.new.line', { n: 12 }),
				});
			}
		}
		expect(lookOf(LANGUAGES.en, { id: 'karaoke_star', value: 12 }).title).toBe('A new award');
		expect(lookOf(LANGUAGES.en, { id: 'karaoke_star', value: 12 }).line).toBe('12');
	});
});

describe('gameOf', () => {
	it('names the game an award is about by that game’s own name, as the app gives it', () => {
		expect(gameOf(LANGUAGES.en, gamesIn('en'), 'rate')).toBe('Rate');
		expect(gameOf(LANGUAGES.es, gamesIn('es'), 'quiz')).toBe(gamesIn('es').name('quiz'));
	});

	it('says the night, for the night’s own awards', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			expect(gameOf(t, gamesIn(language as 'en' | 'es'), null)).toBe(t('night'));
		}
		expect(gameOf(LANGUAGES.en, gamesIn('en'), null)).toBe('The night');
	});

	it('says another game, for one this version doesn’t know', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			expect(gameOf(t, gamesIn(language as 'en' | 'es'), 'karaoke')).toBe(t('anotherGame'));
			expect(gameOf(t, undefined, 'rate')).toBe(t('anotherGame'));
		}
		expect(gameOf(LANGUAGES.en, gamesIn('en'), 'karaoke')).toBe('Another game');
	});
});
