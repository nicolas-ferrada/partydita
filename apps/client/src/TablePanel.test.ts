// A table's panel drawn to HTML: a table with no game says it's coming, a locked game says so and
// never launches its lobby, and an available one launches its lobby in a room, from the registry
// alone.
import {
	translator,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import type { RoomView } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { LaunchedLobby, LobbyLauncher } from './gameHost/lobby';
import { gameAt, type GameRegistry } from './gameHost/registry';
import TablePanel from './TablePanel.svelte';

const t = translator('en');
const i18n: I18n = { locale: 'en', t, setLocale() {} };

/** A room in the lobby, Luna's. */
function room(game: RoomView['game'] = null): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: 'p-luna',
		contentLocale: 'en',
		players: [],
		selectedGame: null,
		game,
		lastResult: null,
		audience: { count: 0 },
	};
	return { you: 'p-luna', seq: 7, view, private: null, online: [] };
}

/** A stay in a room, as it stands. */
function stay(state: RoomConnectionState): RoomConnection {
	return {
		subscribe(run: (state: RoomConnectionState) => void) {
			run(state);
			return () => {};
		},
		state,
	} as unknown as RoomConnection;
}

/** A second game, fake, launched from the trivia table: all the client learns of it is its line. */
function registryWith(available: boolean): { registry: GameRegistry; loads: () => number } {
	let loads = 0;
	const registry: GameRegistry = {
		quiz: {
			name: { en: 'Trivia night', es: '[es] Trivia night' },
			load: () => {
				loads += 1;
				return new Promise(() => {});
			},
			table: 'trivia',
			available,
		},
	};
	return { registry, loads: () => loads };
}

function draw(registry: GameRegistry, connection: RoomConnection | undefined) {
	const launches: string[] = [];
	const launch: LobbyLauncher = (game): LaunchedLobby => {
		launches.push(game.id);
		return {
			subscribe(run) {
				run('loading');
				return () => {};
			},
			state: 'loading',
			attach: () => () => {},
			retry() {},
		};
	};
	const html = render(TablePanel, {
		props: {
			table: 'trivia',
			game: gameAt(registry, 'trivia'),
			i18n,
			connection,
			launch,
			canHide: false,
			plazaHidden: false,
			onBack() {},
			onTogglePlaza() {},
		},
	}).body;
	return { html, launches };
}

describe('a table’s panel', () => {
	it('says a table with no game this app has is coming soon', () => {
		const { html, launches } = draw({}, stay({ phase: 'in', room: room() }));
		expect(html).toContain(t('table.soon'));
		expect(launches).toEqual([]);
	});

	it('says a locked game is locked, and never launches its lobby, in a room or out of one', () => {
		const { registry, loads } = registryWith(false);
		for (const connection of [stay({ phase: 'in', room: room() }), undefined]) {
			const { html, launches } = draw(registry, connection);
			expect(html).toContain(t('game.locked'));
			expect(html).not.toContain(t('table.noRoom'));
			expect(launches).toEqual([]);
		}
		expect(loads()).toBe(0);
	});

	it('launches an available game’s own lobby in a room, which says it loads', () => {
		const { registry } = registryWith(true);
		const { html, launches } = draw(registry, stay({ phase: 'in', room: room() }));
		expect(launches).toEqual(['quiz']);
		expect(html).toContain(t('game.loading'));
		expect(html).not.toContain(t('game.locked'));
	});

	it('asks to get into a room first, waits for it, and leaves a game that runs to its screen', () => {
		const { registry } = registryWith(true);
		const running = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		const cases: [RoomConnection | undefined, string][] = [
			[undefined, t('table.noRoom')],
			[stay({ phase: 'connecting' }), t('room.connecting')],
			[stay({ phase: 'in', room: room(running) }), t('table.placeholder')],
		];
		for (const [connection, says] of cases) {
			const { html, launches } = draw(registry, connection);
			expect(html).toContain(says);
			expect(launches).toEqual([]);
		}
	});
});
