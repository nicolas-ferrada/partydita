import { LOCALES } from '@partydita/core';
import type { GameModule } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import {
	gameAt,
	gameEntry,
	gameNameOf,
	GAMES,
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

	it('launches each game from a table of its own', () => {
		const tables = Object.values(GAMES).map((entry) => entry.table);
		expect(new Set(tables).size).toBe(tables.length);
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
	const registry: GameRegistry = { quiz };

	it('finds a game the app has by the id the room names it by', () => {
		expect(gameEntry(registry, 'quiz')).toBe(quiz);
		expect(gameNameOf(registry, 'quiz')).toBe(quiz.name);
	});

	it('finds none for a game the app doesn’t have, known or not', () => {
		for (const id of ['rate', 'a_newer_game', 'constructor']) {
			expect(gameEntry(registry, id), id).toBeUndefined();
			expect(gameNameOf(registry, id), id).toBeNull();
		}
	});

	it('finds the game launched from a table, by its id, and none at a table without one', () => {
		expect(gameAt(registry, 'trivia')).toEqual({ id: 'quiz', entry: quiz });
		expect(gameAt(registry, 'tutti')).toBeUndefined();
	});
});
