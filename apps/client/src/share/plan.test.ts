// Which image a game's result is drawn as: the night's postcard where the game hands over a whole
// night, with everyone's face and its words, and a phone's story of its podium otherwise.
import { ICONS } from '@partydita/game-kit/icons';
import type { SharedResult } from '@partydita/game-kit/share';
import { describe, expect, it } from 'vitest';
import type { Picture } from './paint';
import { planOf } from './plan';

const ANA = { id: 'p-ana', name: 'Ana', avatar: null };
const BETO = { id: 'p-beto', name: 'Beto', avatar: null };
const CARO = { id: 'p-caro', name: 'Caro', avatar: null };

const PODIUM = [
	{ ...ANA, points: '30 pts', place: 1 },
	{ ...BETO, points: '20 pts', place: 2 },
];

const AWARD = {
	icon: ICONS.star,
	teases: false,
	game: 'Rate',
	title: 'Mind Reader',
	line: 'Guessed the exact number 4 times',
	winners: [CARO],
};

const GAME: SharedResult = { podium: PODIUM };

const NIGHT: SharedResult = {
	podium: PODIUM,
	award: AWARD,
	night: {
		title: 'Game night',
		since: new Date(2026, 10, 14, 21).getTime(),
		group: [ANA, BETO, CARO],
		awards: [AWARD],
	},
};

const WORDS = {
	game: 'Tonight’s Awards',
	line: 'Play free at partydita.com',
	app: 'Partydita',
	locale: 'en',
};

const LOGO: Picture = { source: {} as CanvasImageSource, width: 724, height: 192 };
const LOOK = { faces: new Map(), logo: LOGO, measure: (text: string) => text.length * 5 };

const pixels = ({ width, height, scale }: { width: number; height: number; scale: number }) => [
	width * scale,
	height * scale,
];

describe('planOf', () => {
	it('draws a game’s result as a phone’s story of its podium', () => {
		const plan = planOf(GAME, WORDS);
		expect(pixels(plan.size)).toEqual([1080, 1920]);
		expect(plan.people.map(({ id }) => id)).toEqual(['p-ana', 'p-beto']);
		expect(plan.texts).toContain('Tonight’s Awards');
		expect(pixels(plan.lay(LOOK))).toEqual([1080, 1920]);
	});

	it('draws a whole night as its postcard, with everyone’s face, its title and its date', () => {
		const plan = planOf(NIGHT, WORDS);
		expect(pixels(plan.size)).toEqual([1080, 1350]);
		expect(plan.people.map(({ id }) => id)).toEqual(['p-ana', 'p-beto', 'p-caro']);
		expect(plan.texts).toContain('Game night');
		expect(plan.texts).toContain('November 14, 2026');
		expect(plan.texts).toContain('Mind Reader');
		expect(pixels(plan.lay(LOOK))).toEqual([1080, 1350]);
	});
});
