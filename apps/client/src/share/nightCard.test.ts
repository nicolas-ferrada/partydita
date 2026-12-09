// What the postcard of the night shows: its title, the day it began in the language on screen, who
// won it, its best three, everyone else who played in the night's table's order, every award, and the app's
// words; whose faces it draws; and every word it draws, for the font.
import { ICONS } from '@partydita/game-kit/icons';
import type { SharedNight, SharedPlace } from '@partydita/game-kit/share';
import { describe, expect, it } from 'vitest';
import { dayOf, nightCardOf, nightPeopleOf, nightTextsOf } from './nightCard';

const person = (id: string, name: string) => ({ id, name, avatar: null });
const ANA = person('p-ana', 'Ana');
const BETO = person('p-beto', 'Beto');
const CARO = person('p-caro', 'Caro');
const DANI = person('p-dani', 'Dani');
const ELI = person('p-eli', 'Eli');

// A night that began on the evening of November 14, on the device's own calendar.
const SINCE = new Date(2026, 10, 14, 21, 30).getTime();

const NIGHT: SharedNight = {
	title: 'Game night',
	since: SINCE,
	group: [ANA, CARO, BETO, DANI, ELI],
	awards: [
		{
			icon: ICONS.star,
			teases: false,
			game: 'Rate',
			title: 'Mind Reader',
			line: 'Guessed the exact number 4 times',
			winners: [CARO, ELI],
		},
	],
};

const place = (who: typeof ANA, points: string, at: number): SharedPlace => ({
	...who,
	points,
	place: at,
});

const PODIUM = [place(ANA, '30 pts', 1), place(CARO, '25 pts', 2), place(BETO, '20 pts', 3)];

const WORDS = { locale: 'en', line: 'Play free at partydita.com', app: 'Partydita' };

describe('dayOf', () => {
	it('writes the day in the language on screen, whole', () => {
		expect(dayOf(SINCE, 'en')).toBe('November 14, 2026');
		const long = { year: 'numeric', month: 'long', day: 'numeric' } as const;
		expect(dayOf(SINCE, 'es')).toBe(new Intl.DateTimeFormat('es', long).format(SINCE));
		expect(dayOf(SINCE, 'es')).not.toBe(dayOf(SINCE, 'en'));
	});
});

describe('nightCardOf', () => {
	it('holds the night’s title, the day it began, its best three and every award, with the app’s words', () => {
		const card = nightCardOf(NIGHT, PODIUM, WORDS);
		expect(card).toMatchObject({
			title: 'Game night',
			date: 'November 14, 2026',
			podium: PODIUM,
			awards: NIGHT.awards,
			line: WORDS.line,
			app: WORDS.app,
		});
	});

	it('holds who won the night where the night names them, and nothing of it otherwise', () => {
		const won = nightCardOf({ ...NIGHT, champion: 'Ana won the night!' }, PODIUM, WORDS);
		expect(won.champion).toBe('Ana won the night!');
		expect(nightTextsOf(won)).toContain('Ana won the night!');
		expect(nightCardOf(NIGHT, PODIUM, WORDS)).not.toHaveProperty('champion');
	});

	it('holds everyone else who played, in the night’s table’s order, and nobody twice', () => {
		expect(nightCardOf(NIGHT, PODIUM, WORDS).others).toEqual([DANI, ELI]);
		expect(nightCardOf(NIGHT, PODIUM.slice(0, 1), WORDS).others).toEqual([CARO, BETO, DANI, ELI]);
		expect(nightCardOf(NIGHT, [], WORDS).others).toEqual(NIGHT.group);
	});

	it('stands three on the podium at most', () => {
		const four = [...PODIUM, place(DANI, '10 pts', 4)];
		expect(nightCardOf(NIGHT, four, WORDS).podium).toEqual(PODIUM);
		expect(nightCardOf(NIGHT, four, WORDS).others).toEqual([DANI, ELI]);
	});
});

describe('nightPeopleOf', () => {
	it('draws the face of everyone who played: the podium’s, then everyone else’s', () => {
		expect(nightPeopleOf(nightCardOf(NIGHT, PODIUM, WORDS))).toEqual([ANA, CARO, BETO, DANI, ELI]);
	});
});

describe('nightTextsOf', () => {
	it('holds every word the postcard draws, and never an id', () => {
		const texts = nightTextsOf(nightCardOf(NIGHT, PODIUM, WORDS));
		for (const word of [
			'Game night',
			'November 14, 2026',
			'Ana',
			'30 pts',
			'Dani',
			'Eli',
			'Mind Reader',
			WORDS.line,
			WORDS.app,
		]) {
			expect(texts).toContain(word);
		}
		expect(texts).not.toContain('p-');
	});
});
