import {
	LOCALES,
	translator,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import type { RoomPlayer, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createLiveNote, liveNoteText } from './liveNote';
import type { RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const MAR = 'p-9e04b7d1';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

/** Who streams, by id. */
type Live = readonly string[];

const player = (id: string, name: string, live: Live): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
	...(live.includes(id) ? { live: true } : {}),
});

/** Luna's room, with Sol and Mar, those in `live` streaming. */
function room(live: Live, extra: Partial<RoomSnapshot> = {}): RoomSnapshot {
	const view: RoomView = {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
		step: 0,
		hostId: SOL,
		players: [player(SOL, 'Sol', live), player(LUNA, 'Luna', live), player(MAR, 'Mar', live)],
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
			seats: 0,
			hostPicks: false,
		},
	};
	return { you: LUNA, seq: 1, view, private: null, online: [LUNA, SOL, MAR], ...extra };
}

const inRoom = (live: Live, extra?: Partial<RoomSnapshot>): RoomConnectionState => ({
	phase: 'in',
	room: room(live, extra),
});

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay() {
	let state: RoomConnectionState = { phase: 'connecting' };
	const runs = new Set<(state: RoomConnectionState) => void>();
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
	} as unknown as RoomConnection;
	return {
		connection,
		set(next: RoomConnectionState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** The player's way into rooms, which the test moves from one stay to the next. */
function fakeRooms() {
	let state: RoomsState = { kind: 'finding', way: 'mine' };
	const runs = new Set<(state: RoomsState) => void>();
	return {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		enter(connection: RoomConnection) {
			state = { kind: 'room', room: ROOM, way: 'code', connection };
			for (const run of [...runs]) run(state);
		},
		leave() {
			state = { kind: 'finding', way: 'mine' };
			for (const run of [...runs]) run(state);
		},
	};
}

/** A notice following one stay, which the test drives. */
function inAStay() {
	const rooms = fakeRooms();
	const notice = createLiveNote(rooms);
	const stay = fakeStay();
	rooms.enter(stay.connection);
	return { rooms, notice, stay };
}

describe('the notice that the room is live', () => {
	it('shows once as the room goes live with the player in it, naming who streams', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom([]));
		expect(notice.names).toBeUndefined();

		stay.set(inRoom([SOL]));
		expect(notice.names).toEqual(['Sol']);

		// Mar goes live too while it shows: it names both, in the room's order.
		stay.set(inRoom([MAR, SOL]));
		expect(notice.names).toEqual(['Sol', 'Mar']);
	});

	it('goes with "Got it", and stays away while the room stays live', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom([]));
		stay.set(inRoom([SOL]));
		notice.dismiss();
		expect(notice.names).toBeUndefined();

		stay.set(inRoom([SOL]));
		stay.set(inRoom([SOL, MAR]));
		expect(notice.names).toBeUndefined();
	});

	it('shows again only once the room stopped being live and goes live again', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom([SOL]));
		notice.dismiss();
		stay.set(inRoom([]));
		expect(notice.names).toBeUndefined();

		stay.set(inRoom([MAR]));
		expect(notice.names).toEqual(['Mar']);
	});

	it('goes by itself as the room stops being live', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom([SOL]));
		stay.set(inRoom([]));
		expect(notice.names).toBeUndefined();
	});

	it('shows to a member coming back into a room already live', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom([SOL]));
		expect(notice.names).toEqual(['Sol']);
	});

	it('never shows to the player who streams there', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom([LUNA]));
		expect(notice.names).toBeUndefined();
		stay.set(inRoom([LUNA, SOL]));
		expect(notice.names).toBeUndefined();

		// Showing as Sol went live, it goes as the player goes live too.
		const other = inAStay();
		other.stay.set(inRoom([SOL]));
		other.stay.set(inRoom([SOL, LUNA]));
		expect(other.notice.names).toBeUndefined();
	});

	it('never shows after the door, which told the player already', () => {
		const { notice, stay } = inAStay();
		stay.set({ phase: 'door', streamers: ['Sol'] });
		stay.set(inRoom([SOL]));
		expect(notice.names).toBeUndefined();

		// The room stopped being live, and went live again: no door told them this time.
		stay.set(inRoom([]));
		stay.set(inRoom([SOL]));
		expect(notice.names).toEqual(['Sol']);
	});

	it('never shows in the audience, where the player is no member', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom([], { audience: { points: 0 } }));
		stay.set(inRoom([SOL], { audience: { points: 0 } }));
		expect(notice.names).toBeUndefined();
	});

	it('keeps what it showed, or that it went, while the room reconnects', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom([SOL]));
		stay.set({ phase: 'reconnecting', room: room([SOL]) });
		expect(notice.names).toEqual(['Sol']);
		stay.set(inRoom([SOL]));
		expect(notice.names).toEqual(['Sol']);

		notice.dismiss();
		stay.set({ phase: 'reconnecting', room: room([SOL]) });
		stay.set(inRoom([SOL]));
		expect(notice.names).toBeUndefined();
	});

	it('goes as the stay is over', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom([SOL]));
		stay.set({ phase: 'out', exit: { why: 'gone' } });
		expect(notice.names).toBeUndefined();

		const other = inAStay();
		other.stay.set(inRoom([SOL]));
		other.rooms.leave();
		expect(other.notice.names).toBeUndefined();
	});

	it('starts afresh with each stay', () => {
		const { rooms, notice, stay } = inAStay();
		stay.set(inRoom([SOL]));
		notice.dismiss();

		const next = fakeStay();
		rooms.enter(next.connection);
		next.set(inRoom([SOL]));
		expect(notice.names).toEqual(['Sol']);
	});

	it('tells its subscribers each change, and only changes', () => {
		const { notice, stay } = inAStay();
		const told: (readonly string[] | undefined)[] = [];
		notice.subscribe((names) => told.push(names));
		stay.set(inRoom([]));
		stay.set(inRoom([SOL]));
		stay.set(inRoom([SOL]));
		notice.dismiss();
		expect(told).toEqual([undefined, ['Sol'], undefined]);
	});
});

describe('what the notice says', () => {
	it.each(LOCALES)('names one streamer, or several joined as a sentence, in %s', (locale) => {
		const t = translator(locale);
		expect(liveNoteText(t, ['Sol'])).toBe(t('live.noticeOne', { names: 'Sol' }));
		expect(liveNoteText(t, ['Sol', 'Mar'])).toBe(
			t('live.noticeMany', { names: `Sol ${t('live.noticeAnd')} Mar` }),
		);
		expect(liveNoteText(t, ['Ana', 'Sol', 'Mar'])).toBe(
			t('live.noticeMany', { names: `Ana, Sol ${t('live.noticeAnd')} Mar` }),
		);
	});
});
