import type { RoomSnapshot } from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { waitsForPlayers } from './waitingForPlayers';

const person = (id: string, extra: Partial<RoomPlayer> = {}): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
	...extra,
});

const bot = (id: string): RoomPlayer => person(id, { platform: 'bot', level: null });

/**
 * A room in its lobby with `players`, those in `online` here, `game` picked, and `bots` of the
 * room's that would sit at it.
 */
function lobby({
	players,
	online = players.filter((player) => player.platform !== 'bot').map((player) => player.id),
	game = null,
	bots = 0,
}: {
	players: readonly RoomPlayer[];
	online?: readonly string[];
	game?: string | null;
	bots?: number;
}): RoomSnapshot {
	const view: RoomView = {
		id: 'room-1',
		code: 'QX7P',
		seq: 1,
		step: 0,
		hostId: players[0]?.id ?? null,
		contentLocale: 'en',
		players,
		selectedGame: game === null ? null : { id: game, options: {} },
		game: null,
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
		bots: { max: 3, seats: bots, humansOnly: [] },
	};
	return { you: players[0]?.id ?? 'p-luna', seq: 1, view, private: null, online };
}

describe('waitsForPlayers', () => {
	it('waits with one person and no game picked, a party being two', () => {
		expect(waitsForPlayers(lobby({ players: [person('luna')] }))).toBe(true);
		expect(waitsForPlayers(lobby({ players: [person('luna'), person('sol')] }))).toBe(false);
	});

	it('waits by the fewest players of the game picked', () => {
		const two = [person('luna'), person('sol')];
		expect(waitsForPlayers(lobby({ players: two, game: 'impostor' }))).toBe(true);
		expect(waitsForPlayers(lobby({ players: two, game: 'rate' }))).toBe(true);
		expect(waitsForPlayers(lobby({ players: two, game: 'quiz' }))).toBe(false);
		expect(waitsForPlayers(lobby({ players: two, game: 'shuffle' }))).toBe(false);
		const three = [...two, person('caro')];
		expect(waitsForPlayers(lobby({ players: three, game: 'impostor' }))).toBe(false);
	});

	it('counts the bots that would sit at the game picked, as the room says', () => {
		const players = [person('luna'), bot('@bot:1')];
		expect(waitsForPlayers(lobby({ players, bots: 1 }))).toBe(false);
		// A game bots only watch seats none of them.
		expect(waitsForPlayers(lobby({ players, bots: 0 }))).toBe(true);
		const three = [person('luna'), bot('@bot:1'), bot('@bot:2')];
		expect(waitsForPlayers(lobby({ players: three, game: 'impostor', bots: 1 }))).toBe(true);
		expect(waitsForPlayers(lobby({ players: three, game: 'impostor', bots: 2 }))).toBe(false);
	});

	it('waits for the persons a game needs, which its bots never make up', () => {
		const two = [person('luna'), person('sol'), bot('@bot:1')];
		expect(waitsForPlayers(lobby({ players: two, game: 'doodle_chain', bots: 1 }))).toBe(true);
		const three = [person('luna'), person('sol'), person('caro')];
		expect(waitsForPlayers(lobby({ players: three, game: 'doodle_chain' }))).toBe(false);
	});

	it('counts only the people here: someone away isn’t', () => {
		const players = [person('luna'), person('sol')];
		expect(waitsForPlayers(lobby({ players, online: ['luna'] }))).toBe(true);
	});

	it('waits as for a party with a game picked that this app doesn’t know', () => {
		expect(waitsForPlayers(lobby({ players: [person('luna')], game: 'karaoke' }))).toBe(true);
		const two = [person('luna'), person('sol')];
		expect(waitsForPlayers(lobby({ players: two, game: 'karaoke' }))).toBe(false);
	});

	it('never waits while a game runs', () => {
		const room = lobby({ players: [person('luna')] });
		const game = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		expect(waitsForPlayers({ ...room, view: { ...room.view, game } })).toBe(false);
	});
});
