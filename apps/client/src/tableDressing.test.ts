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
		expect(dressingOf(room('impostor', 'shuffle'), GAMES)).toBe('mix');
	});

	it("stands it plain for a game this app doesn't have, or one that wears no dressing", () => {
		expect(dressingOf(room('chess'), GAMES)).toBeNull();
		const bare: GameRegistry = {
			impostor: {
				name: { en: 'A game', es: '[es] A game' },
				card: fakeCard(),
				load: () => Promise.reject(new Error('not loaded')),
				available: true,
			},
		};
		expect(dressingOf(room('impostor'), bare)).toBeNull();
	});

	it('gives every game this app has a dressing of its own', () => {
		const worn = listedGames(GAMES).map(({ entry }) => entry.dressing);
		expect(worn.every((dressing) => dressing !== undefined)).toBe(true);
		expect(new Set(worn).size).toBe(worn.length);
	});
});
