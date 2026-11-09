import { LOCALES } from '@partydita/core';
import type { GameModule } from '@partydita/game-kit';
import { sceneProblems } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';
import { SHUFFLE_WHEEL } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import {
	gameEntry,
	gameNameOf,
	GAMES,
	listedGames,
	type GameEntry,
	type GameRegistry,
} from './registry';
import { textProblems } from './texts';

/** How long a game's module may take to load and compile in a test, on a busy machine. */
const LOAD_MS = 30_000;

describe('GAMES', () => {
	it('lists every game this app has at the table, in the lobby’s order', () => {
		expect(listedGames(GAMES).map(({ id }) => id)).toEqual([
			'impostor',
			'tutti_frutti',
			'rate',
			'dilemma',
			'hidden_word',
			'quiz',
			'twenty_one',
		]);
	});

	it('offers Trivia at the table, where it can be picked and started', () => {
		expect(gameEntry(GAMES, 'quiz')?.available).toBe(true);
	});

	it('offers 21 at the table, where it can be picked and started', () => {
		expect(gameEntry(GAMES, 'twenty_one')?.available).toBe(true);
	});

	// Each game's module loads in a case of its own, given more than vitest's 5 s: loading one
	// compiles its components, and the first also game-kit's, which a machine busy with the other
	// workspaces' tests takes longer for. One case for them all would grow with every game it lists.
	for (const [id, entry] of Object.entries(GAMES)) {
		it(
			`lists ${id} with a module that’s its own, with its texts in every language`,
			async () => {
				const module = await entry.load();
				expect(module.id).toBe(id);
				expect(textProblems(module.texts)).toEqual([]);
			},
			LOAD_MS,
		);
	}

	it('names each game in every language', () => {
		for (const [id, entry] of Object.entries(GAMES)) {
			for (const locale of LOCALES) {
				expect(entry.name[locale].trim(), `${id} ${locale}`).not.toBe('');
			}
		}
	});

	it('gives the games a Zapping match can play a round of, as the API’s contract lists them, their line on the wheel', () => {
		const rounds = listedGames(GAMES).filter(({ entry }) => entry.wheel !== undefined);
		expect(rounds.map(({ id }) => id)).toEqual(SHUFFLE_WHEEL);
	});

	it('says each line on the wheel in every language, and in no other', () => {
		for (const [id, { wheel }] of Object.entries(GAMES)) {
			if (wheel === undefined) continue;
			expect(Object.keys(wheel).sort(), id).toEqual([...LOCALES].sort());
			for (const locale of LOCALES) {
				expect(wheel[locale].trim(), `${id} ${locale}`).not.toBe('');
			}
		}
	});

	it('gives each game a card of its own: a line in every language, a color and a scene', () => {
		const scenes = new Set<string>();
		for (const [id, { card }] of Object.entries(GAMES)) {
			for (const locale of LOCALES) {
				expect(card.line[locale].trim(), `${id} ${locale}`).not.toBe('');
			}
			expect(Object.keys(PALETTE), id).toContain(card.color);
			expect(card.scene.trim(), id).not.toBe('');
			scenes.add(card.scene);
		}
		expect(scenes.size).toBe(Object.keys(GAMES).length);
	});

	it('draws each game’s scene with shapes alone, as the page takes it under Discord’s policy', () => {
		for (const [id, { card }] of Object.entries(GAMES)) {
			expect(sceneProblems(card.scene), id).toEqual([]);
		}
	});

	it('marks none of today’s games as a mode, which plays a bit of the others', () => {
		for (const [id, entry] of Object.entries(GAMES)) expect(entry.mode, id).toBeUndefined();
	});
});

describe('the registry', () => {
	const module: Promise<GameModule> = new Promise(() => {});
	const quiz: GameEntry = {
		name: { en: 'Trivia night', es: '[es] Trivia night' },
		card: fakeCard(),
		load: () => module,
		available: true,
	};
	const rate: GameEntry = { ...quiz, name: { en: 'Rate it', es: '[es] Rate it' } };
	const impostor: GameEntry = { ...quiz, name: { en: 'Impostor', es: '[es] Impostor' } };
	// Written out of the lobby's order, which the table's choice follows all the same.
	const registry: GameRegistry = { quiz, impostor, rate };

	it('finds a game the app has by the id the room names it by', () => {
		expect(gameEntry(registry, 'quiz')).toBe(quiz);
		expect(gameNameOf(registry, 'quiz')).toBe(quiz.name);
	});

	it('finds none for a game the app doesn’t have, known or not', () => {
		for (const id of ['dilemma', 'a_newer_game', 'constructor']) {
			expect(gameEntry(registry, id), id).toBeUndefined();
			expect(gameNameOf(registry, id), id).toBeNull();
		}
	});

	it('lists every game it has, by their ids, in the order the lobby lists them', () => {
		expect(listedGames(registry)).toEqual([
			{ id: 'impostor', entry: impostor },
			{ id: 'rate', entry: rate },
			{ id: 'quiz', entry: quiz },
		]);
		expect(listedGames({})).toEqual([]);
	});
});
