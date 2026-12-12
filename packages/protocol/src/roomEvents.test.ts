import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { readRoomEvent, roomEvent, type RoomEventType } from './roomEvents';

const luna = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';
const member = { id: luna };

/** Each room event: data as the server sends it, and data that's off-shape. */
const EVENTS: { readonly [Type in RoomEventType]: { good: object; offShape: unknown } } = {
	player_joined: {
		good: { id: '@bot:1', name: 'Pixel', role: 'player', bot: true },
		offShape: { id: luna, name: 'Luna', role: 'host' },
	},
	player_left: { good: { id: luna, reason: 'audience' }, offShape: { id: luna, reason: 'bored' } },
	player_removed: { good: member, offShape: {} },
	player_kicked: { good: member, offShape: { id: 1 } },
	bot_removed: { good: { id: '@bot:2' }, offShape: null },
	host_changed: { good: { hostId: null }, offShape: {} },
	player_renamed: { good: { id: luna, name: 'Lu' }, offShape: { id: luna } },
	player_avatar: { good: member, offShape: undefined },
	player_live: { good: { id: luna, live: false }, offShape: { id: luna, live: 'on' } },
	level_up: { good: { id: luna, level: 5 }, offShape: { id: luna, level: '5' } },
	game_selected: {
		good: { id: 'quiz', options: { questions: 10 } },
		offShape: { id: 'quiz' },
	},
	locale_changed: { good: { locale: 'pt' }, offShape: { locale: 'fr' } },
	game_started: {
		good: { gameId: 'impostor', players: [luna, '@bot:1'] },
		offShape: { gameId: 'impostor', players: luna },
	},
	game_ended: {
		good: { gameId: 'impostor', scores: { [luna]: 3, '@publico': 1 }, reason: 'completed' },
		offShape: { gameId: 'impostor', scores: {}, reason: 'timeout' },
	},
	audience_first: { good: { on: true }, offShape: { on: 1 } },
	audience_invite: { good: member, offShape: [] },
	audience_seated: {
		good: { id: luna, reason: 'live_ended' },
		offShape: { id: luna, reason: 'bored' },
	},
	audience_declined: { good: member, offShape: { name: 'Luna' } },
	audience_answered: { good: { key: 'r2:q1' }, offShape: { key: 3 } },
	audience_paid: { good: { key: 'r2:q1' }, offShape: {} },
};

describe('readRoomEvent', () => {
	it('reads each room event’s data', () => {
		for (const [type, { good }] of Object.entries(EVENTS)) {
			expect(readRoomEvent({ type, data: good })).toEqual({ type, data: good });
		}
	});

	it('refuses each room event’s off-shape data', () => {
		for (const [type, { offShape }] of Object.entries(EVENTS)) {
			expect(() => readRoomEvent({ type, data: offShape }), type).toThrow(ProtocolError);
		}
	});

	it('narrows the data by the event’s type', () => {
		const event = readRoomEvent({ type: 'host_changed', data: { hostId: luna } });
		if (event?.type !== 'host_changed') throw new Error('a host_changed should read as one');
		const hostId: string | null = event.data.hostId;
		expect(hostId).toBe(luna);
	});

	it('keeps the data’s optional fields missing, and leaves out fields it doesn’t know', () => {
		const left = readRoomEvent({ type: 'player_left', data: { id: luna, at: 1 } });
		expect(left).toEqual({ type: 'player_left', data: { id: luna } });
		expect(left !== null && 'reason' in left.data).toBe(false);
	});

	it('reads a member of Partydita’s team joining, and nobody else as one', () => {
		const dev = { id: luna, name: 'Luna', role: 'player', team: true };
		expect(readRoomEvent({ type: 'player_joined', data: dev })).toEqual({
			type: 'player_joined',
			data: dev,
		});
		const joined = readRoomEvent({
			type: 'player_joined',
			data: { id: luna, name: 'Luna', role: 'player' },
		});
		expect(joined !== null && 'team' in joined.data).toBe(false);
		expect(() => readRoomEvent({ type: 'player_joined', data: { ...dev, team: false } })).toThrow(
			ProtocolError,
		);
	});

	it('reads a seat taken from the audience with no reason, as one taken by the player or an invitation', () => {
		const seated = readRoomEvent({ type: 'audience_seated', data: member });
		expect(seated).toEqual({ type: 'audience_seated', data: member });
		expect(seated !== null && 'reason' in seated.data).toBe(false);
		expect(() => readRoomEvent({ type: 'audience_seated', data: 'luna' })).toThrow(ProtocolError);
	});

	it('reads a member leaving with a public room’s move to a fuller one', () => {
		const left = { type: 'player_left', data: { id: luna, reason: 'moved' } };
		expect(readRoomEvent(left)).toEqual(left);
	});

	it('leaves a game’s own event, or a newer one, to someone else', () => {
		expect(readRoomEvent({ type: 'vote_cast', data: { by: luna } })).toBeNull();
		expect(readRoomEvent({ type: 'constructor' })).toBeNull();
		expect(readRoomEvent({ type: 'toString', data: {} })).toBeNull();
	});
});

describe('roomEvent', () => {
	it('reads an event’s type and keeps its data as it came, or missing', () => {
		const data = { by: luna, extra: [1] };
		expect(roomEvent({ type: 'vote_cast', data }, 'event').data).toBe(data);
		expect(roomEvent({ type: 'reveal' }, 'event')).toEqual({ type: 'reveal' });
		expect('data' in roomEvent({ type: 'reveal' }, 'event')).toBe(false);
	});

	it('refuses an event with no type', () => {
		for (const value of [null, {}, { type: 3 }, { data: {} }]) {
			expect(() => roomEvent(value, 'event')).toThrow(ProtocolError);
		}
	});
});
