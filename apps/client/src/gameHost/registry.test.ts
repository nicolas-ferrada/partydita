import type { GameModule } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { gameEntry, GAMES, type GameRegistry } from './registry';
import { textProblems } from './texts';

describe('GAMES', () => {
	it('lists only games whose module is theirs, with their texts in every language', async () => {
		for (const [id, entry] of Object.entries(GAMES)) {
			const module = await entry.load();
			expect(module.id, id).toBe(id);
			expect(textProblems(module.texts), id).toEqual([]);
		}
	});
});

describe('gameEntry', () => {
	const module: Promise<GameModule> = new Promise(() => {});
	const registry: GameRegistry = { impostor: { load: () => module, table: 'impostor' } };

	it('finds a game the app has by the id the room names it by', () => {
		expect(gameEntry(registry, 'impostor')?.table).toBe('impostor');
	});

	it('finds none for a game the app doesn’t have, known or not', () => {
		expect(gameEntry(registry, 'quiz')).toBeUndefined();
		expect(gameEntry(registry, 'a_newer_game')).toBeUndefined();
		expect(gameEntry(registry, 'constructor')).toBeUndefined();
	});
});
