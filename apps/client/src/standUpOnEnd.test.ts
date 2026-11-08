import type { RoomConnection } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { RoomsState } from './rooms';
import { standUpWhenStayEnds } from './standUpOnEnd';
import { createViews } from './views';

const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

/** The rooms as a store the test moves the player in and out of. */
function roomsStore(initial: RoomsState) {
	let state = initial;
	const runs = new Set<(state: RoomsState) => void>();
	return {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => {
				runs.delete(run);
			};
		},
		set(next: RoomsState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

// Only its identity counts here: the stay is never opened.
const connection = {} as RoomConnection;
const IN_ROOM: RoomsState = { kind: 'room', room: ROOM, way: 'code', connection };

/** A player in a room, sitting at the Trivia table. */
function seated() {
	const rooms = roomsStore(IN_ROOM);
	const views = createViews(() => false);
	standUpWhenStayEnds(rooms, views);
	views.sit('trivia');
	expect(views.state.view.kind).toBe('table');
	return { rooms, views };
}

describe('a stay that ends without the player leaving', () => {
	it.each(['room.removed', 'room.blocked'] as const)(
		'brings a player at a table back to their own plaza, where the panel says why: %s',
		(ended) => {
			const { rooms, views } = seated();
			rooms.set({ kind: 'none', ended });
			expect(views.state.view).toEqual({ kind: 'plaza' });
		},
	);

	it('leaves the player at the table while the stay goes on', () => {
		const { rooms, views } = seated();
		rooms.set({ ...IN_ROOM });
		expect(views.state.view.kind).toBe('table');
	});

	it('leaves the player at the table when a way in fails, which is no stay ending', () => {
		const rooms = roomsStore({ kind: 'finding', way: 'activity' });
		const views = createViews(() => false);
		standUpWhenStayEnds(rooms, views);
		views.sit('tutti');
		rooms.set({ kind: 'none', failure: 'room.activityUnreachable' });
		expect(views.state.view.kind).toBe('table');
	});
});
