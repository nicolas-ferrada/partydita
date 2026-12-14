import type { Locale } from '@partydita/core';
import type { GameModule } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import { otherGames } from './otherGames';
import type { GameEntry, GameRegistry } from './registry';

/** A module that never comes in: naming a game must never load it. */
const NEVER: Promise<GameModule> = new Promise(() => {});

let loads = 0;
const load = (): Promise<GameModule> => {
	loads += 1;
	return NEVER;
};

const quiz: GameEntry = {
	name: { en: 'Trivia night', es: '[es] Trivia night', pt: '[pt] Trivia night' },
	card: fakeCard(),
	wheel: { en: 'Answer fast', es: '[es] Answer fast', pt: '[pt] Answer fast' },
	load,
	available: true,
};
const rate: GameEntry = {
	name: { en: 'Rate it', es: '[es] Rate it', pt: '[pt] Rate it' },
	card: { ...fakeCard(), color: 'yellow', scene: '<rect width="60" height="60" fill="#fff"/>' },
	wheel: { en: 'Read the table', es: '[es] Read the table', pt: '[pt] Read the table' },
	load,
	available: true,
};
// A game a match can't play a round of: it has no line on the wheel.
const awards: GameEntry = {
	name: { en: 'The big night', es: '[es] The big night', pt: '[pt] The big night' },
	card: fakeCard(),
	load,
	available: true,
};
// Written out of the lobby's order, which the wheel follows all the same.
const registry: GameRegistry = { quiz, awards, rate };

/** The games as a game gets them, in the language the test sets. */
function setUp(start: Locale = 'en') {
	let locale = start;
	return {
		games: otherGames(registry, () => locale),
		setLocale: (next: Locale) => void (locale = next),
	};
}

describe('otherGames: any game by name', () => {
	it('names a game this app has in the language on screen, as it switches', () => {
		const { games, setLocale } = setUp();
		expect(games.name('quiz')).toBe('Trivia night');
		expect(games.name('awards')).toBe('The big night');
		setLocale('es');
		expect(games.name('quiz')).toBe('[es] Trivia night');
		expect(games.name('awards')).toBe('[es] The big night');
	});

	it('names none for a game this app doesn’t have, known or not', () => {
		const { games } = setUp();
		for (const id of ['dilemma', 'a_newer_game', 'constructor', '']) {
			expect(games.name(id), id).toBeNull();
		}
	});
});

describe('otherGames: the games a match can play a round of', () => {
	it('are the registry’s games with a line on the wheel, in the lobby’s order', () => {
		const { games } = setUp();
		expect(games.rounds.map(({ id }) => id)).toEqual(['rate', 'quiz']);
	});

	it('each say their name and their line in the language on screen, as it switches', () => {
		const { games, setLocale } = setUp();
		const said = () => games.rounds.map((game) => [game.id, game.name(), game.line()]);
		expect(said()).toEqual([
			['rate', 'Rate it', 'Read the table'],
			['quiz', 'Trivia night', 'Answer fast'],
		]);
		setLocale('es');
		expect(said()).toEqual([
			['rate', '[es] Rate it', '[es] Read the table'],
			['quiz', '[es] Trivia night', '[es] Answer fast'],
		]);
	});

	it('each carry their card’s picture, its scene on its color, as their tile draws it', () => {
		const { games } = setUp();
		expect(games.rounds.map(({ card: { color, scene } }) => [color, scene])).toEqual([
			['yellow', '<rect width="60" height="60" fill="#fff"/>'],
			['lilac', fakeCard().scene],
		]);
	});

	it('are none from a registry with no line on the wheel', () => {
		expect(otherGames({ awards }, () => 'en').rounds).toEqual([]);
		expect(otherGames({}, () => 'en').rounds).toEqual([]);
	});

	it('load no game to name them', () => {
		const before = loads;
		const { games } = setUp();
		games.name('quiz');
		for (const game of games.rounds) game.line();
		expect(loads).toBe(before);
	});
});
