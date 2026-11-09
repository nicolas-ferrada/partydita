import { LOCALES } from '@partydita/core';
import type { GameModule } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import {
	gameEntry,
	gameNameOf,
	GAMES,
	gamesAt,
	type GameEntry,
	type GameRegistry,
} from './registry';
import { textProblems } from './texts';

describe('GAMES', () => {
	it('lists only games whose module is theirs, with their texts in every language', async () => {
		for (const [id, entry] of Object.entries(GAMES)) {
			const module = await entry.load();
			expect(module.id, id).toBe(id);
			expect(textProblems(module.texts), id).toEqual([]);
		}
	});

	it('names each game in every language', () => {
		for (const [id, entry] of Object.entries(GAMES)) {
			for (const locale of LOCALES) {
				expect(entry.name[locale].trim(), `${id} ${locale}`).not.toBe('');
			}
		}
	});
});

describe('the registry', () => {
	const module: Promise<GameModule> = new Promise(() => {});
	const quiz: GameEntry = {
		name: { en: 'Trivia night', es: '[es] Trivia night' },
		load: () => module,
		table: 'trivia',
		available: true,
	};
	const rate: GameEntry = { ...quiz, name: { en: 'Rate it', es: '[es] Rate it' } };
	const impostor: GameEntry = { ...quiz, table: 'impostor' };
	// Written out of the lobby's order, which a table's family follows all the same.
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

	it('finds the family of games a table hosts, by their ids, in the order the lobby lists them', () => {
		expect(gamesAt(registry, 'trivia')).toEqual([
			{ id: 'rate', entry: rate },
			{ id: 'quiz', entry: quiz },
		]);
		expect(gamesAt(registry, 'impostor')).toEqual([{ id: 'impostor', entry: impostor }]);
	});

	it('finds no game at a table whose games this app doesn’t have yet', () => {
		expect(gamesAt(registry, 'tutti')).toEqual([]);
	});
});
