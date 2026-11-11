// What the image of a result shows: the game's name, its best three and the award it features, as
// the game handed them over, and the app's line; everyone it names once; and every word it draws.
import type { SharedAward, SharedPlace } from '@partydita/game-kit';
import { ICONS } from '@partydita/game-kit/icons';
import { describe, expect, it } from 'vitest';
import { cardOf, peopleOf, textsOf } from './card';

const place = (id: string, name: string, points: string, at: number): SharedPlace => ({
	id,
	name,
	avatar: null,
	points,
	place: at,
});

const PODIUM = [
	place('ana', 'Ana', '15 points', 1),
	place('beto', 'Beto', '12 points', 2),
	place('caro', 'Caro', '6 points', 3),
	place('dani', 'Dani', '4 points', 4),
];

const AWARD: SharedAward = {
	icon: ICONS.trophy,
	teases: false,
	game: 'Rate',
	title: 'Telepath',
	line: '4 exact guesses',
	winners: [
		{ id: 'caro', name: 'Caro', avatar: 'p:rocket' },
		{ id: 'eva', name: 'Eva', avatar: null },
	],
};

const WORDS = { game: 'Impostor', line: 'Play free at partydita.com', app: 'Partydita' };

describe('cardOf', () => {
	it('holds the game’s name, its best three, the app’s line and no award for a game', () => {
		expect(cardOf({ podium: PODIUM }, WORDS)).toEqual({
			game: 'Impostor',
			podium: PODIUM.slice(0, 3),
			award: null,
			line: 'Play free at partydita.com',
			app: 'Partydita',
		});
	});

	it('holds the award the night features', () => {
		expect(cardOf({ podium: PODIUM, award: AWARD }, WORDS).award).toBe(AWARD);
	});
});

describe('peopleOf', () => {
	it('names everyone on the card once, the podium first', () => {
		const card = cardOf({ podium: PODIUM, award: AWARD }, WORDS);
		expect(peopleOf(card).map(({ id }) => id)).toEqual(['ana', 'beto', 'caro', 'eva']);
	});
});

describe('textsOf', () => {
	it('holds every word the card draws', () => {
		const said = textsOf(cardOf({ podium: PODIUM, award: AWARD }, WORDS));
		for (const words of [
			'Impostor',
			'Ana',
			'15 points',
			'Telepath',
			'Rate',
			'Eva',
			'partydita.com',
		]) {
			expect(said).toContain(words);
		}
		expect(said).not.toContain('Dani');
	});
});
