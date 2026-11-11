import type { RoomView, ServerMessage, Welcome } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { applyMessage, snapshotOf } from './snapshot';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';

function view(seq: number, changes: Partial<RoomView> = {}): RoomView {
	return {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq,
		step: 0,
		hostId: LUNA,
		players: [],
		contentLocale: 'en',
		selectedGame: null,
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
			seats: 10,
			hostPicks: false,
		},
		...changes,
	};
}

const WELCOME: Welcome = {
	t: 'welcome',
	you: LUNA,
	seq: 5,
	serverTime: 1_793_551_000_000,
	view: view(5),
	private: { word: 'luna' },
	online: [LUNA, SOL],
};

const ROOM = snapshotOf(WELCOME);

const state = (seq: number, changes: Partial<RoomView> = {}): ServerMessage => ({
	t: 'state',
	seq,
	cid: null,
	by: null,
	events: [],
	view: view(seq, changes),
});

describe('snapshotOf', () => {
	it("keeps what a welcome says of the room and the player's place in it", () => {
		expect(ROOM).toEqual({
			you: LUNA,
			seq: 5,
			view: view(5),
			private: { word: 'luna' },
			online: [LUNA, SOL],
		});
		const watching = snapshotOf({ ...WELCOME, audience: { points: 40 } });
		expect(watching).toEqual({ ...ROOM, audience: { points: 40 } });
	});

	it('leaves out a stream screen’s watch, which this app never opens', () => {
		expect(snapshotOf({ ...WELCOME, watch: true })).toEqual(ROOM);
	});
});

describe('applyMessage', () => {
	it('applies the next state', () => {
		const { room, gap } = applyMessage(ROOM, state(6, { hostId: SOL }));
		expect(room).toEqual({ ...ROOM, seq: 6, view: view(6, { hostId: SOL }) });
		expect(gap).toBe(false);
	});

	it('applies a state that skips a seq, and says so', () => {
		const { room, gap } = applyMessage(ROOM, state(8));
		expect(room.seq).toBe(8);
		expect(room.view).toEqual(view(8));
		expect(gap).toBe(true);
	});

	it('ignores a state the room already has', () => {
		for (const seq of [4, 5]) {
			expect(applyMessage(ROOM, state(seq))).toEqual({ room: ROOM, gap: false });
		}
		expect(applyMessage(ROOM, state(5)).room).toBe(ROOM);
	});

	it("replaces the view with an fx's, keeping the seq, and only when it brings one", () => {
		const fx = { t: 'fx', cid: null, by: SOL, events: [{ type: 'mark' }] } as const;
		expect(applyMessage(ROOM, fx).room).toBe(ROOM);
		const { room } = applyMessage(ROOM, { ...fx, view: view(5, { step: 2 }) });
		expect(room).toEqual({ ...ROOM, view: view(5, { step: 2 }) });
	});

	it('takes the fresh view an fx brings with no events, as after who is here changed', () => {
		const here = applyMessage(ROOM, { t: 'presence', online: [SOL] }).room;
		const fresh = view(5, { step: 2 });
		const { room } = applyMessage(here, { t: 'fx', cid: null, by: null, events: [], view: fresh });
		expect(room).toEqual({ ...ROOM, online: [SOL], view: fresh });
	});

	it('replaces the private view, who is online, and the player’s points in the audience', () => {
		expect(applyMessage(ROOM, { t: 'private', seq: 6, data: null }).room.private).toBeNull();
		expect(applyMessage(ROOM, { t: 'presence', online: [SOL] }).room.online).toEqual([SOL]);
		const watching = snapshotOf({ ...WELCOME, audience: { points: 40 } });
		expect(applyMessage(watching, { t: 'audience_me', points: 55 }).room).toEqual({
			...watching,
			audience: { points: 55 },
		});
	});

	it('ignores an audience_me to a member, who has no points in the audience', () => {
		expect(applyMessage(ROOM, { t: 'audience_me', points: 12 })).toEqual({
			room: ROOM,
			gap: false,
		});
		expect(applyMessage(ROOM, { t: 'audience_me', points: 12 }).room).toBe(ROOM);
	});

	it('updates the audience with a crowd after a state: its top, last vote, invitation and door option stay', () => {
		const audience: RoomView['audience'] = {
			top: [{ id: 'a-1', name: 'Ana', points: 120 }],
			last: { game: 'quiz', key: '3', counts: [4, 1], value: 0 },
			invite: { id: 'a-2', name: 'Beto', at: 1_793_551_000_000 },
			first: true,
			count: 4,
			hands: [{ id: 'a-2', name: 'Beto', avatar: null }],
			seats: 1,
			hostPicks: true,
		};
		const after = applyMessage(ROOM, state(6, { audience })).room;
		const hands = [{ id: 'a-3', name: 'Caro', avatar: 'p:rabbit' }];
		// The door option stays on, while nobody playing here opens the places to the audience.
		const crowd = { t: 'crowd', count: 6, hands, seats: 0, hostPicks: false } as const;
		const { room, gap } = applyMessage(after, crowd);
		expect(room).toEqual({
			...after,
			view: view(6, { audience: { ...audience, count: 6, hands, seats: 0, hostPicks: false } }),
		});
		expect(gap).toBe(false);
		expect(room.seq).toBe(6);
	});

	it('replaces everything with a welcome', () => {
		const changed = applyMessage(ROOM, { t: 'presence', online: [] }).room;
		const fresh: Welcome = { ...WELCOME, seq: 9, view: view(9), private: null, online: [SOL] };
		expect(applyMessage(changed, fresh)).toEqual({ room: snapshotOf(fresh), gap: false });
	});

	it("leaves the room as it is for the messages that don't change it", () => {
		const others: ServerMessage[] = [
			{ t: 'ack', cid: 'k3j9x0aa' },
			{ t: 'hb_ack' },
			{ t: 'walk', id: SOL, pos: [1, 2] },
			{ t: 'err', code: 'not_host', cid: 'k3j9x0aa' },
		];
		for (const message of others) expect(applyMessage(ROOM, message).room).toBe(ROOM);
	});
});
