// A podium as the image of a game's result shows it: its best three who scored, by name, avatar and
// points, in their places.
import { describe, expect, it } from 'vitest';
import { sharedPodium } from './share';
import { standingsOf } from './standings';

const NAMES: Readonly<Record<string, string>> = {
	'p-ana': 'Ana',
	'p-beto': 'Beto',
	'p-caro': 'Caro',
	'p-dani': 'Dani',
};
const AVATARS: Readonly<Record<string, string | null>> = {
	'p-ana': 'p:rocket',
	'p-beto': null,
	'p-caro': 'u:7',
};

const who = {
	nameOf: (id: string) => NAMES[id] ?? id,
	avatarOf: (id: string) => AVATARS[id] ?? null,
	points: (total: number) => `${total} pts`,
};

describe('sharedPodium', () => {
	it('takes the best three, as the podium names them, with their avatars, points and places', () => {
		const standings = standingsOf(
			{ 'p-ana': 15, 'p-beto': 15, 'p-caro': 6, 'p-dani': 4 },
			Object.keys(NAMES),
		);
		expect(sharedPodium(standings, who)).toEqual([
			{ id: 'p-ana', name: 'Ana', avatar: 'p:rocket', points: '15 pts', place: 1 },
			{ id: 'p-beto', name: 'Beto', avatar: null, points: '15 pts', place: 1 },
			{ id: 'p-caro', name: 'Caro', avatar: 'u:7', points: '6 pts', place: 3 },
		]);
	});

	it('takes fewer where fewer played', () => {
		const standings = standingsOf({ 'p-ana': 3, 'p-dani': 9 }, Object.keys(NAMES));
		expect(sharedPodium(standings, who).map(({ name, place }) => [name, place])).toEqual([
			['Dani', 1],
			['Ana', 2],
		]);
	});

	it('takes only who scored, as the podium stands them, and nobody where nobody did', () => {
		const standings = standingsOf({ 'p-ana': 0, 'p-beto': 5, 'p-caro': 0 }, Object.keys(NAMES));
		expect(sharedPodium(standings, who).map(({ name }) => name)).toEqual(['Beto']);
		const none = standingsOf({ 'p-ana': 0, 'p-beto': 0 }, Object.keys(NAMES));
		expect(sharedPodium(none, who)).toEqual([]);
	});
});
