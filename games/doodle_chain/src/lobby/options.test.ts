import type { LobbySnapshot } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { changeDoodle, doodleOptionsOf } from './options';

const lobbyOf = (selected: LobbySnapshot['selected']): LobbySnapshot => ({
	selected,
	contentLocale: 'es',
	contentLocales: ['es', 'en'],
	mayStart: true,
	members: [],
	bots: null,
});

describe('the lobby’s options', () => {
	it('reads the time the room holds', () => {
		const lobby = lobbyOf({ id: 'doodle_chain', options: { timeScale: 1.5 } });
		expect(doodleOptionsOf(lobby)).toEqual({ timeScale: 1.5 });
		expect(doodleOptionsOf(lobbyOf({ id: 'rate', options: {} }))).toBeUndefined();
	});

	it('picks the game with a time the server takes', () => {
		const lobby = lobbyOf({ id: 'doodle_chain', options: { timeScale: 1 } });
		expect(changeDoodle(lobby, { timeScale: 2 })?.payload).toEqual({
			gameId: 'doodle_chain',
			options: { timeScale: 2 },
		});
		expect(changeDoodle(lobby, { timeScale: 3 })).toBeNull();
	});
});
