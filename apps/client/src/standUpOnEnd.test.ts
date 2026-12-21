import type { RoomConnection, RoomConnectionState, RoomExit, RoomSnapshot } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { RoomsState } from './rooms';
import { standUpWhenStayEnds } from './standUpOnEnd';
import { createViews } from './views';

const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const LUNA = 'p-5b0f3c2e';

const SNAPSHOT: RoomSnapshot = {
	you: LUNA,
	seq: 1,
	view: {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
		step: 0,
		hostId: LUNA,
		players: [
			{
				id: LUNA,
				name: 'Luna',
				role: 'player',
				platform: 'web',
				avatar: null,
				character: null,
				level: 1,
			},
		],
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
	},
	private: null,
	online: [LUNA],
};

/** A store the test moves along, as the rooms or a stay's connection. */
function store<T>(initial: T) {
	let state = initial;
	const runs = new Set<(state: T) => void>();
	return {
		subscribe(run: (state: T) => void) {
			runs.add(run);
			run(state);
			return () => {
				runs.delete(run);
			};
		},
		get state() {
			return state;
		},
		set(next: T) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** A player in a room, sitting at the Trivia table. */
function seated() {
	const stay = store<RoomConnectionState>({ phase: 'connecting' });
	const connection = stay as unknown as RoomConnection;
	const inRoom: RoomsState = { kind: 'room', room: ROOM, way: 'code', connection };
	const rooms = store<RoomsState>(inRoom);
	const views = createViews(() => false);
	standUpWhenStayEnds(rooms, views);
	views.sit('games');
	expect(views.state.view.kind).toBe('table');
	return { rooms, stay, inRoom, views };
}

describe('a stay that ends without the player leaving', () => {
	it.each([
		'room.removed',
		'room.blocked',
		'room.gone',
		'room.fullNow',
		'room.audienceFull',
	] as const)(
		'brings a player at a table back to the plaza, as they’re taken home, which says why: %s',
		(ended) => {
			const { rooms, views } = seated();
			rooms.set({ kind: 'finding', way: 'mine', back: ended });
			expect(views.state.view).toEqual({ kind: 'plaza' });
		},
	);

	it('brings a player at a table back to the plaza where the Activity’s room ended their stay', () => {
		const { rooms, views } = seated();
		rooms.set({ kind: 'failed', failure: 'room.removed' });
		expect(views.state.view).toEqual({ kind: 'plaza' });
	});

	it('brings a player at a table back to the plaza as their suspension ends the stay', () => {
		const { rooms, stay, views } = seated();
		const ban = { until: null, reason: 'other' } as const;
		stay.set({ phase: 'out', exit: { why: 'banned', ban } });
		rooms.set({ kind: 'suspended', ban });
		expect(views.state.view).toEqual({ kind: 'plaza' });
	});

	it('brings a player at a table back to the plaza as the server’s maintenance ends the stay', () => {
		const { stay, views } = seated();
		stay.set({ phase: 'out', exit: { why: 'failed', failure: { kind: 'maintenance' } } });
		expect(views.state.view).toEqual({ kind: 'plaza' });
	});

	it.each<RoomExit>([
		{ why: 'closed', reason: 'replaced', code: 4009 },
		{ why: 'failed', failure: { kind: 'note', text: 'failure.unexpected', retry: true } },
	])('leaves a player at a table where the stay stopped, paused as it was: %o', (exit) => {
		const { stay, views } = seated();
		stay.set({ phase: 'out', exit });
		stay.set({ phase: 'connecting' });
		expect(views.state.view.kind).toBe('table');
	});

	it('leaves the player at the table while the stay goes on, or opens the room again', () => {
		const { rooms, stay, inRoom, views } = seated();
		rooms.set({ ...inRoom });
		stay.set({ phase: 'in', room: SNAPSHOT });
		stay.set({ phase: 'reconnecting', room: SNAPSHOT });
		expect(views.state.view.kind).toBe('table');
	});

	it('leaves the player at the table when a way in fails, which is no stay ending', () => {
		const rooms = store<RoomsState>({ kind: 'finding', way: 'activity' });
		const views = createViews(() => false);
		standUpWhenStayEnds(rooms, views);
		views.sit('games');
		rooms.set({ kind: 'failed', failure: 'room.activityUnreachable' });
		expect(views.state.view.kind).toBe('table');
	});

	it('leaves the player at the table as a link that found no room takes them home', () => {
		const rooms = store<RoomsState>({ kind: 'finding', way: 'code', code: ROOM.code });
		const views = createViews(() => false);
		standUpWhenStayEnds(rooms, views);
		views.sit('games');
		rooms.set({ kind: 'finding', way: 'mine', back: 'room.gone' });
		expect(views.state.view.kind).toBe('table');
	});
});
