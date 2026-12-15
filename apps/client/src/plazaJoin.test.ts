// What the plaza's chip over Play offers, from fake views of the room: a public room's countdown in
// its lobby, its next round while a game runs to one who isn't at its table, and nothing in a
// private room or the room's audience.
import type { RoomSnapshot } from '@partydita/core';
import type { GameState, RoomPlayer } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { plazaJoin } from './plazaJoin';
import type { PublicCountdown } from './publicCountdown';

const COUNTDOWN: PublicCountdown = {
	startAt: 1_793_551_020_000,
	clock: { now: () => 1_793_551_000_000 },
	game: { en: 'Shuffle', es: 'Zapping', pt: 'Zapping' },
};
const SHUFFLE: GameState = { id: 'shuffle', phase: 'spin', deadline: null, view: {} };

interface RoomOptions {
	readonly game?: GameState;
	/** Whether the room has Beto, the player, at its table. */
	readonly seated?: boolean;
	readonly public?: boolean;
	readonly audience?: true;
}

function roomWith({
	game,
	seated = false,
	public: open = true,
	audience,
}: RoomOptions = {}): RoomSnapshot {
	const beto: RoomPlayer = {
		id: 'beto',
		name: 'Beto',
		role: game && !seated ? 'spectator' : 'player',
		platform: 'web',
		avatar: null,
		character: null,
		level: 1,
		...(seated ? { atTable: true } : {}),
	};
	return {
		you: 'beto',
		seq: 1,
		view: {
			id: 'room-1',
			code: 'KMRT',
			seq: 1,
			step: 1,
			hostId: open ? null : 'beto',
			contentLocale: 'en',
			...(open ? { public: true } : {}),
			players: [beto],
			selectedGame: null,
			game: game ?? null,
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
		private: null,
		online: ['beto'],
		...(audience ? { audience: { points: 0 } } : {}),
	};
}

describe('plazaJoin', () => {
	it('offers a public room’s countdown in its lobby, at its table or not', () => {
		expect(plazaJoin(roomWith(), COUNTDOWN)).toEqual({ kind: 'countdown', countdown: COUNTDOWN });
		expect(plazaJoin(roomWith({ seated: true }), COUNTDOWN)?.kind).toBe('countdown');
		expect(plazaJoin(roomWith(), null)).toBeUndefined();
	});

	it('offers the next round while a game runs to one who isn’t at its table', () => {
		expect(plazaJoin(roomWith({ game: SHUFFLE }), null)).toEqual({ kind: 'nextRound' });
		expect(plazaJoin(roomWith({ game: SHUFFLE, seated: true }), null)).toBeUndefined();
	});

	it('offers nothing in a private room, in the room’s audience, or out of a room', () => {
		expect(plazaJoin(roomWith({ public: false }), COUNTDOWN)).toBeUndefined();
		expect(plazaJoin(roomWith({ public: false, game: SHUFFLE }), null)).toBeUndefined();
		expect(plazaJoin(roomWith({ audience: true }), COUNTDOWN)).toBeUndefined();
		expect(plazaJoin(roomWith({ audience: true, game: SHUFFLE }), null)).toBeUndefined();
		expect(plazaJoin(undefined, COUNTDOWN)).toBeUndefined();
	});
});
