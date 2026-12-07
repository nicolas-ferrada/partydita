import type { RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './gameHost/fakeCard';
import { GAMES, listedGames, type GameRegistry } from './gameHost/registry';
import { dressingOf } from './tableDressing';

type Games = Pick<RoomView, 'game' | 'selectedGame'>;

/** A room's view with `picked` picked by its host and `running` running, or neither. */
const room = (picked: string | null, running: string | null = null): Games => ({
	selectedGame: picked === null ? null : { id: picked, options: {} },
	game: running === null ? null : { id: running, phase: 'play', deadline: null, view: {} },
});

describe('dressingOf', () => {
	it('stands the table plain outside a room, and at the choice, with no game picked', () => {
		expect(dressingOf(undefined, GAMES)).toBeNull();
		expect(dressingOf(room(null), GAMES)).toBeNull();
	});

	it("dresses it for the game the host picked, in its lobby, as that game's line says", () => {
		expect(dressingOf(room('impostor'), GAMES)).toBe('dusk');
		expect(dressingOf(room('twenty_one'), GAMES)).toBe('felt');
	});

	it('dresses it for the game running, over the one picked, as one the room opens itself', () => {
		expect(dressingOf(room('quiz', 'quiz'), GAMES)).toBe('quizShow');
		expect(dressingOf(room(null, 'awards'), GAMES)).toBe('stage');
		expect(dressingOf(room('quiz', 'impostor'), GAMES)).toBe('dusk');
	});

	it('leaves the table as it drew outside a room for the recommended game, picked or running', () => {
		const recommended = listedGames(GAMES).find(({ entry }) => entry.recommended)?.id ?? null;
		expect(recommended).not.toBeNull();
		const first = dressingOf(undefined, GAMES);
		expect(dressingOf(room(recommended), GAMES)).toBe(first);
		expect(dressingOf(room(null, recommended), GAMES)).toBe(first);
		expect(dressingOf(room('impostor', recommended), GAMES)).toBe(first);
	});

	it("stands it plain for a game this app doesn't have, or one that wears no dressing", () => {
		expect(dressingOf(room('chess'), GAMES)).toBeNull();
		const bare: GameRegistry = {
			impostor: {
				name: { en: 'A game', es: '[es] A game', pt: '[pt] A game' },
				card: fakeCard(),
				load: () => Promise.reject(new Error('not loaded')),
				available: true,
			},
		};
		expect(dressingOf(room('impostor'), bare)).toBeNull();
	});

	it('gives every game this app has a dressing of its own, but the recommended one', () => {
		const worn = listedGames(GAMES)
			.filter(({ entry }) => entry.recommended !== true)
			.map(({ entry }) => entry.dressing);
		expect(worn.every((dressing) => dressing !== undefined)).toBe(true);
		expect(new Set(worn).size).toBe(worn.length);
	});
});
