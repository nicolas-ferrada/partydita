import type { RoomSnapshot } from '@partydita/core';
import { characterFor, designFor } from '@partydita/plaza/characters';
import {
	AUDIENCE_SEAT,
	readCharacterKey,
	type PlayerRole,
	type RoomPlayer,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { gameSnapshot } from './snapshot';

const member = (id: string, role: PlayerRole = 'player'): RoomPlayer => ({
	id,
	name: id.toUpperCase(),
	role,
	platform: id.startsWith('@bot') ? 'bot' : 'web',
	avatar: id === 'ana' ? 'preset:fox' : null,
	character: null,
	level: 1,
});

function roomOf(you: string, players: readonly RoomPlayer[], online: readonly string[]) {
	const room: RoomSnapshot = {
		you,
		seq: 8,
		view: {
			id: 'room-1',
			code: 'KMRT',
			seq: 8,
			step: 5,
			hostId: 'ana',
			contentLocale: 'en',
			players,
			selectedGame: null,
			game: { id: 'impostor', phase: 'vote', deadline: 60_000, view: { round: 2 } },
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
		},
		private: { round: 2, role: 'civilian' },
		online,
	};
	return room;
}

describe('gameSnapshot', () => {
	it('gives the game its phase, deadline, views and step, who plays it, who hosts and who leads', () => {
		const players = [member('ana'), member('zoe', 'spectator'), member('beto'), member('@bot:1')];
		expect(gameSnapshot(roomOf('beto', players, ['ana', 'beto']), true)).toEqual({
			phase: 'vote',
			deadline: 60_000,
			step: 5,
			view: { round: 2 },
			private: { round: 2, role: 'civilian' },
			seats: [
				{
					id: 'ana',
					name: 'ANA',
					avatar: 'preset:fox',
					character: characterFor('ana'),
					bot: false,
					away: false,
				},
				{
					id: 'beto',
					name: 'BETO',
					avatar: null,
					character: characterFor('beto'),
					bot: false,
					away: false,
				},
				{
					id: '@bot:1',
					name: '@BOT:1',
					avatar: null,
					character: characterFor('@bot:1'),
					bot: true,
					away: false,
				},
			],
			you: 'beto',
			host: 'ana',
			mayLead: false,
			watching: false,
			live: true,
			started: false,
			asRound: false,
			crowd: { count: 0, top: [], last: null },
		});
	});

	it('dresses each seat as the plaza draws them: what they chose, or else what their id gives', () => {
		const chosen = 'lime.chullo.gold.face=mask.pattern=dots';
		const players = [
			{ ...member('ana'), character: chosen },
			member('beto'),
			{ ...member('caro'), character: 'purple.jetpack.silver' },
			member('@bot:1'),
		];
		const seats = gameSnapshot(roomOf('beto', players, ['ana', 'beto']), true)?.seats ?? [];
		expect(seats.map(({ character }) => character)).toEqual([
			readCharacterKey(chosen),
			characterFor('beto'),
			characterFor('caro'),
			characterFor('@bot:1'),
		]);
		// The plaza draws each one from their key, or from none: the same design either way.
		for (const [k, seat] of seats.entries()) {
			const key = readCharacterKey(players[k]?.character ?? null);
			expect(designFor(seat.id, seat.character)).toEqual(designFor(seat.id, key));
		}
	});

	it('gives the game the room’s audience as everyone sees it: its count, its top and its last vote', () => {
		const room = roomOf('beto', [member('ana'), member('beto')], ['ana', 'beto']);
		const top = [{ id: 'zoe', name: 'Zoe', points: 120 }];
		const last = { game: 'impostor', key: 'v2', counts: [3, 1], value: 0 };
		const audience = { ...room.view.audience, top, last, count: 4, hands: [], seats: 2 };
		const snapshot = gameSnapshot({ ...room, view: { ...room.view, audience } }, true);
		expect(snapshot?.crowd).toEqual({ count: 4, top, last });
	});

	it('gives someone in the audience the seat as theirs, its private view and the room’s audience', () => {
		const players = [member('ana'), member('beto')];
		const room = roomOf('zoe', players, ['ana', 'beto']);
		const top = [{ id: 'zoe', name: 'Zoe', points: 40 }];
		const audience = { ...room.view.audience, top, count: 2 };
		const seat = { hand: ['7h', 'Kd'] };
		const snapshot = gameSnapshot(
			{ ...room, view: { ...room.view, audience }, private: seat, audience: { points: 40 } },
			true,
		);
		expect(snapshot).toMatchObject({
			you: AUDIENCE_SEAT,
			inAudience: true,
			private: seat,
			watching: false,
			host: 'ana',
			crowd: { count: 2, top, last: null },
		});
		expect(snapshot?.seats.map(({ id }) => id)).toEqual(['ana', 'beto']);
	});

	it('says nothing of the audience to a member', () => {
		const room = roomOf('beto', [member('ana'), member('beto')], ['ana', 'beto']);
		expect(gameSnapshot(room, true)?.inAudience).toBeUndefined();
	});

	it('says the game started while the player was in the room, where the host heard it', () => {
		const room = roomOf('beto', [member('ana'), member('beto')], ['ana', 'beto']);
		expect(gameSnapshot(room, true, true)?.started).toBe(true);
	});

	it('says the player’s streamer mode is on, as a member and in the audience, and nothing while it’s off', () => {
		const room = roomOf('beto', [member('ana'), member('beto')], ['ana', 'beto']);
		expect(gameSnapshot(room, true, false, true)?.streamerMode).toBe(true);
		const inAudience = { ...room, you: 'zoe', audience: { points: 0 } };
		expect(gameSnapshot(inAudience, true, false, true)).toMatchObject({
			inAudience: true,
			streamerMode: true,
		});
		expect(gameSnapshot(room, true, false, false)?.streamerMode).toBeUndefined();
		expect(gameSnapshot(room, true)?.streamerMode).toBeUndefined();
	});

	it('says the game the room runs plays on its own, never as a round of another', () => {
		const room = roomOf('beto', [member('ana'), member('beto')], ['ana', 'beto']);
		expect(gameSnapshot(room, true, true)?.asRound).toBe(false);
	});

	it('says the player only watches, and an away member is away', () => {
		const players = [member('ana'), member('zoe', 'spectator')];
		const snapshot = gameSnapshot(roomOf('zoe', players, ['zoe']), false);
		expect(snapshot).toMatchObject({ watching: true, live: false });
		expect(snapshot?.seats).toEqual([
			{
				id: 'ana',
				name: 'ANA',
				avatar: 'preset:fox',
				character: characterFor('ana'),
				bot: false,
				away: true,
			},
		]);
	});

	it('says who leads the room’s flow: the host, and in a public room, which has none, anyone playing', () => {
		const players = [member('ana'), member('beto'), member('zoe', 'spectator'), member('@bot:1')];
		const hosted = (you: string) => gameSnapshot(roomOf(you, players, ['ana', 'beto']), true);
		expect([hosted('ana')?.mayLead, hosted('beto')?.mayLead]).toEqual([true, false]);
		const open = (you: string, audience?: { points: number }) => {
			const room = roomOf(you, players, ['ana', 'beto']);
			const view = { ...room.view, hostId: null, public: true as const };
			return gameSnapshot({ ...room, view, ...(audience ? { audience } : {}) }, true);
		};
		expect(open('ana')).toMatchObject({ host: null, mayLead: true });
		expect(open('beto')).toMatchObject({ host: null, mayLead: true });
		// One who only watches the game, a bot, and someone in the audience never lead it.
		expect(open('zoe')?.mayLead).toBe(false);
		expect(open('@bot:1')?.mayLead).toBe(false);
		expect(open('sky', { points: 0 })?.mayLead).toBe(false);
	});

	it('gives nothing in the lobby', () => {
		const room = roomOf('ana', [member('ana')], ['ana']);
		expect(gameSnapshot({ ...room, view: { ...room.view, game: null } }, true)).toBeUndefined();
	});
});
