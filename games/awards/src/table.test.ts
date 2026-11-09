// The night's table's layout: places by position in the server's order, the awards each row took of
// the ceremony's, three icons and how many more, the line under each name in both languages, and who
// gets "Back to the lobby".
import { ICONS } from '@partydita/game-kit';
import type { Award, AwardsRow } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { gamesIn, translatorOf } from './fixtures';
import { AWARD_ICONS } from './icons';
import { awardsOf, backShows, ICONS_SHOWN, iconsOf, lineOf, marksOf, placesOf } from './table';
import { en } from './texts/en';
import { es } from './texts/es';

const award = (id: string): Award => ({ id, game: null, winners: ['p-ana'], value: 1 });

const row = (id: string, points: number, extra: Partial<AwardsRow> = {}): AwardsRow => ({
	id,
	played: 7,
	points,
	wins: 2,
	awards: [],
	...extra,
});

describe('placesOf', () => {
	it('numbers each row by its position in the server’s order, from 1, never a shared place', () => {
		const table = [row('p-ana', 52), row('p-caro', 30), row('p-beto', 30), row('p-dani', 41)];
		expect(placesOf(table)).toEqual([
			{ id: 'p-ana', total: 52, place: 1, tied: false },
			{ id: 'p-caro', total: 30, place: 2, tied: false },
			{ id: 'p-beto', total: 30, place: 3, tied: false },
			// Out of order by points, as the server sends it: its order stands.
			{ id: 'p-dani', total: 41, place: 4, tied: false },
		]);
		expect(placesOf([])).toEqual([]);
	});
});

describe('awardsOf', () => {
	it('takes the row’s awards in its order, of those the ceremony gave', () => {
		const ceremony = ['lucky', 'telepath', 'voided', 'mvp'].map(award);
		const took = awardsOf({ awards: ['mvp', 'lucky', 'newer_one', 'voided'] }, ceremony);
		expect(took.map(({ id }) => id)).toEqual(['mvp', 'lucky', 'voided']);
		expect(took[0]).toBe(ceremony[3]);
		expect(awardsOf({ awards: [] }, ceremony)).toEqual([]);
		expect(awardsOf({ awards: ['mvp'] }, [])).toEqual([]);
	});
});

describe('marksOf', () => {
	it('shows each award the row took by its look and its game’s name, in the row’s order', () => {
		const ceremony = [
			{ ...award('voided'), game: 'tutti_frutti' },
			{ ...award('telepath'), game: 'rate' },
			award('mvp'),
			{ ...award('newer_one'), game: 'newer_game' },
		];
		for (const language of ['en', 'es'] as const) {
			const t = translatorOf({ en, es }[language]);
			const games = gamesIn(language);
			const row = { awards: ['mvp', 'newer_one', 'telepath', 'voided', 'not_given'] };
			expect(marksOf(row, ceremony, { t, games })).toEqual([
				{
					id: 'mvp',
					icon: AWARD_ICONS.mvp,
					teases: false,
					title: t('award.mvp'),
					game: t('night'),
				},
				{
					id: 'newer_one',
					icon: ICONS.trophy,
					teases: false,
					title: t('award.new'),
					game: t('anotherGame'),
				},
				{
					id: 'telepath',
					icon: AWARD_ICONS.telepath,
					teases: false,
					title: t('award.telepath'),
					game: games.name('rate'),
				},
				{
					id: 'voided',
					icon: AWARD_ICONS.voided,
					teases: true,
					title: t('award.voided'),
					// A game the app doesn't name here.
					game: t('anotherGame'),
				},
			]);
		}
		expect(
			marksOf({ awards: ['telepath'] }, ceremony, { t: translatorOf(en), games: undefined }),
		).toEqual([
			{
				id: 'telepath',
				icon: AWARD_ICONS.telepath,
				teases: false,
				title: 'Mind Reader',
				game: 'Another game',
			},
		]);
	});
});

describe('iconsOf', () => {
	it('shows the first three, and how many more there are', () => {
		expect(ICONS_SHOWN).toBe(3);
		expect(iconsOf([])).toEqual({ shown: [], more: 0 });
		expect(iconsOf(['a'])).toEqual({ shown: ['a'], more: 0 });
		expect(iconsOf(['a', 'b', 'c'])).toEqual({ shown: ['a', 'b', 'c'], more: 0 });
		expect(iconsOf(['a', 'b', 'c', 'd'])).toEqual({ shown: ['a', 'b', 'c'], more: 1 });
		expect(iconsOf(['a', 'b', 'c', 'd', 'e', 'f'])).toEqual({ shown: ['a', 'b', 'c'], more: 3 });
	});
});

describe('lineOf', () => {
	it('says the games and wins, one, none and many apart, in each language', () => {
		for (const texts of [en, es]) {
			const t = translatorOf(texts);
			const line = (played: number, wins: number) => lineOf(t, row('p-ana', 0, { played, wins }));
			const both = (games: string, wins: string) => t('tableLine', { games, wins });
			expect(line(7, 4)).toBe(both(t('tableGames', { count: 7 }), t('tableWins', { count: 4 })));
			expect(line(1, 1)).toBe(both(t('tableGamesOne'), t('tableWinsOne')));
			expect(line(12, 0)).toBe(both(t('tableGames', { count: 12 }), t('tableWinsNone')));
			expect(line(0, 0)).toBe(both(t('tableGames', { count: 0 }), t('tableWinsNone')));
		}
		expect(lineOf(translatorOf(en), row('p-ana', 0, { played: 7, wins: 4 }))).toBe(
			'7 games · 4 wins',
		);
		expect(lineOf(translatorOf(en), row('p-ana', 0, { played: 1, wins: 0 }))).toBe(
			'1 game · no wins',
		);
	});
});

describe('backShows', () => {
	it('shows only to the host who’s seated', () => {
		expect(backShows({ hosting: true, watching: false })).toBe(true);
		expect(backShows({ hosting: true, watching: true })).toBe(false);
		expect(backShows({ hosting: false, watching: false })).toBe(false);
		expect(backShows({ hosting: false, watching: true })).toBe(false);
	});
});
