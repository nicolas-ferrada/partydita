import type { GameState, PlayerRole, RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { TABLE } from '../tables';
import { fakeCard } from './fakeCard';
import { GAMES as APP_GAMES, type GameRegistry } from './registry';
import { atTable, gameSeat, gameTable, tableOrder } from './seating';

const GAMES: GameRegistry = {
	impostor: {
		name: { en: 'A game', es: '[es] A game', pt: '[pt] A game' },
		card: fakeCard(),
		load: () => new Promise(() => {}),
		available: true,
	},
};

const IMPOSTOR: GameState = { id: 'impostor', phase: 'clues', deadline: null, view: {} };

const member = (id: string, role: PlayerRole = 'player'): RoomPlayer => ({
	id,
	name: id,
	role,
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

function viewOf(players: readonly RoomPlayer[], game: GameState | null = IMPOSTOR): RoomView {
	return {
		id: 'room-1',
		code: 'KMRT',
		seq: 1,
		step: 1,
		hostId: players[0]?.id ?? null,
		contentLocale: 'en',
		players,
		selectedGame: null,
		game,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 0,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
}

describe('tableOrder', () => {
	it('puts those who play first, in the room’s order, then those who watch', () => {
		const view = viewOf([
			member('ana'),
			member('zoe', 'spectator'),
			member('beto'),
			member('yago', 'spectator'),
			member('@bot:1'),
		]);
		expect(tableOrder(view)).toEqual(['ana', 'beto', '@bot:1', 'zoe', 'yago']);
	});
});

describe('gameSeat', () => {
	it('seats each member by their place in the table’s order, at the game’s table', () => {
		const view = viewOf([member('ana'), member('zoe', 'spectator'), member('beto')]);
		expect(gameSeat(view, GAMES, 'ana')).toEqual({ table: 'games', seat: 0 });
		expect(gameSeat(view, GAMES, 'beto')).toEqual({ table: 'games', seat: 1 });
		expect(gameSeat(view, GAMES, 'zoe')).toEqual({ table: 'games', seat: 2 });
	});

	it('moves those after a member who leaves one seat in', () => {
		const view = viewOf([member('beto'), member('cata')]);
		expect(gameSeat(view, GAMES, 'cata')).toEqual({ table: 'games', seat: 1 });
	});

	it('seats everyone at the one table for the night’s awards, as for any game this app has', () => {
		// The room seats its connected members as the ceremony starts, and everyone else watches.
		const awards: GameState = { id: 'awards', phase: 'intro', deadline: null, view: {} };
		const view = viewOf([member('ana'), member('zoe', 'spectator'), member('beto')], awards);
		expect(gameTable(view, APP_GAMES)).toBe(TABLE);
		expect(['ana', 'beto', 'zoe'].map((id) => gameSeat(view, APP_GAMES, id))).toEqual([
			{ table: TABLE, seat: 0 },
			{ table: TABLE, seat: 1 },
			{ table: TABLE, seat: 2 },
		]);
	});

	it('seats nobody in the lobby, at a game this app doesn’t have, or out of the room', () => {
		const players = [member('ana')];
		expect(gameSeat(viewOf(players, null), GAMES, 'ana')).toBeUndefined();
		expect(gameSeat(viewOf(players, { ...IMPOSTOR, id: 'quiz' }), GAMES, 'ana')).toBeUndefined();
		expect(gameSeat(viewOf(players), GAMES, 'nobody')).toBeUndefined();
		expect(gameTable(viewOf(players, { ...IMPOSTOR, id: 'quiz' }), GAMES)).toBeUndefined();
		expect(gameTable(viewOf(players), GAMES)).toBe('games');
	});
});

describe('atTable', () => {
	it('lists who sits in each seat as the strip shows them, leaving empty seats out', () => {
		const view = viewOf([member('ana'), member('beto'), member('zoe', 'spectator')]);
		expect(atTable(view, [4, 2, 0, 1, 3, 5])).toEqual(['zoe', 'ana', 'beto']);
	});
});
