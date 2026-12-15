import {
	UNAVAILABLE,
	type Platform,
	type PreferenceStorage,
	type RoomConnection,
} from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createFriendsStart } from './friendsStart';
import { createMenu } from './menu';
import type { Rooms, RoomsState } from './rooms';

const MINE: RoomRef = { roomId: 'b7d2'.repeat(16), code: 'HOME' };
const IN_MINE: RoomsState = {
	kind: 'room',
	room: MINE,
	way: 'mine',
	connection: {} as RoomConnection,
};

/** The player's way into rooms, as the test tells it. */
function fakeRooms() {
	let state: RoomsState = { kind: 'waiting' };
	const runs = new Set<(state: RoomsState) => void>();
	const rooms: Pick<Rooms, 'subscribe'> = {
		subscribe(run) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
	};
	return {
		rooms,
		tell(next: RoomsState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** A tab's storage that keeps what it's told, by key, as a page that comes back to the tab finds it. */
function tabStorage(): PreferenceStorage & { readonly available: true } {
	const kept = new Map<string, string>();
	return {
		available: true,
		get: (key) => kept.get(key),
		set: (key, value) => {
			kept.set(key, value);
			return true;
		},
	};
}

/** The page's start, with the tab's storage the test gives it, as a page that comes back finds it. */
function setUp(tab: Platform['storage'] = tabStorage()) {
	const friends = createMenu();
	const start = createFriendsStart(friends, tab);
	const rooms = fakeRooms();
	start.follow(rooms.rooms);
	/** The start, as the rooms run it once the player may play: its room found as it says. */
	const run = (found: RoomsState = IN_MINE): boolean => {
		const publicRoom = start.startsPublic();
		rooms.tell({ kind: 'finding', way: publicRoom ? 'public' : 'mine' });
		rooms.tell(found);
		return publicRoom;
	};
	return { friends, start, rooms, run };
}

describe('the entry’s way with friends', () => {
	it('starts in a public room after "Play", as without an entry, and opens nothing', () => {
		const { friends, start, run } = setUp();
		start.choose(false);
		expect(run()).toBe(true);
		expect(friends.open).toBe(false);
		expect(start.state).toBe(false);
	});

	it('starts at home after its press, and opens Friends there once the room has the player, on Invite', () => {
		const { friends, start, rooms } = setUp();
		start.choose(true);
		expect(start.startsPublic()).toBe(false);
		rooms.tell({ kind: 'finding', way: 'mine' });
		expect(friends.open).toBe(false);
		rooms.tell(IN_MINE);
		expect(friends.open).toBe(true);
		expect(start.state).toBe(true);
	});

	it('puts Invite first only until Friends closes', () => {
		const { friends, start, run } = setUp();
		start.choose(true);
		run();
		friends.setOpen(false);
		expect(start.state).toBe(false);
		friends.setOpen(true);
		expect(start.state).toBe(false);
	});

	it('takes the last press’s way, as after a refused nickname and "Play"', () => {
		const { friends, start, run } = setUp();
		start.choose(true);
		start.choose(false);
		expect(run()).toBe(true);
		expect(friends.open).toBe(false);
	});

	it('spends the choice at the start: a later start, as after a sign-out, goes as "Play"’s', () => {
		const { friends, start, run } = setUp();
		start.choose(true);
		expect(run()).toBe(false);
		friends.setOpen(false);
		expect(run()).toBe(true);
		expect(friends.open).toBe(false);
	});

	it('opens nothing of its own where home doesn’t come, nor once the session ended', () => {
		for (const found of [
			{ kind: 'failed', failure: 'room.tooManyRooms' },
			{ kind: 'waiting' },
		] as const) {
			const { friends, start, run, rooms } = setUp();
			start.choose(true);
			run(found);
			expect(friends.open).toBe(false);
			expect(start.state).toBe(false);
			// Nor later, as a room comes another way.
			rooms.tell(IN_MINE);
			expect(friends.open).toBe(false);
		}
	});
});

describe('the way with friends through a provider’s sign-in', () => {
	it('comes back with the page the provider sends back to the tab, and opens Friends there', () => {
		const tab = tabStorage();
		const left = setUp(tab);
		left.start.choose(true);
		// The provider took the whole page away: the page that comes back starts anew in the tab.
		const back = setUp(tab);
		expect(back.start.chosen).toBe(true);
		expect(back.run()).toBe(false);
		expect(back.friends.open).toBe(true);
		expect(back.start.state).toBe(true);
	});

	it('is spent by the start: a reload after it starts in a public room', () => {
		const tab = tabStorage();
		setUp(tab).start.choose(true);
		expect(setUp(tab).run()).toBe(false);
		const reloaded = setUp(tab);
		expect(reloaded.start.chosen).toBe(false);
		expect(reloaded.run()).toBe(true);
		expect(reloaded.friends.open).toBe(false);
	});

	it('takes the last press’s way across pages too', () => {
		const tab = tabStorage();
		const first = setUp(tab);
		first.start.choose(true);
		// Back from the provider without signing in, the next press goes as "Play"'s.
		const back = setUp(tab);
		back.start.choose(false);
		expect(setUp(tab).run()).toBe(true);
	});

	it('starts as "Play"’s where the tab can’t keep it, and still within the page', () => {
		const left = setUp(UNAVAILABLE);
		left.start.choose(true);
		expect(setUp(UNAVAILABLE).run()).toBe(true);
		expect(left.run()).toBe(false);
	});
});
