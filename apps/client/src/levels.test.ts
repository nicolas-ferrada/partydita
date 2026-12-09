// The players' levels every avatar wears its rank by: the room's, as its view says them and as the
// stay last had it, never a bot's or the audience's seat's, and the player's own from their session
// where the room doesn't say it, as out of a room. They change at once with the room's view, and the
// avatars a game draws in a Svelte tree of its own wear them, with no change to the game.
import {
	translator,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
	type SessionState,
} from '@partydita/core';
import { ScoreSheet, type GameSeat } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	type PublicUser,
	type RoomPlayer,
	type RoomRef,
	type RoomView,
} from '@partydita/protocol';
import { provideLevels } from '@partydita/ui';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it } from 'vitest';
import { followLevels, levelsOf } from './levels';
import type { RoomsState } from './rooms';

const LUNA = 'p-luna';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

const member = (id: string, level: number | null): RoomPlayer => ({
	id,
	name: id.slice(2),
	role: 'player',
	platform: id.startsWith('@bot:') ? 'bot' : 'web',
	avatar: null,
	character: null,
	level,
});

/** The room's view, with `players`. */
function view(players: readonly RoomPlayer[]): RoomView {
	return {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
		step: 0,
		hostId: LUNA,
		players,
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
}

const snapshot = (players: readonly RoomPlayer[]): RoomSnapshot => ({
	you: LUNA,
	seq: 1,
	view: view(players),
	private: null,
	online: players.map(({ id }) => id),
});

/** Luna, signed in at `level`. */
function luna(level: number): SessionState {
	const user: PublicUser = {
		id: LUNA,
		name: 'Luna',
		kind: 'user',
		avatar: null,
		character: null,
		level,
	};
	return {
		user,
		claims: { aud: 'session', sub: LUNA, name: 'Luna', kind: 'user', lvl: level, exp: 0 },
		consent: true,
	};
}

/** A store the test moves along, as the session, the rooms or a stay's connection. */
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

/** A stay that opens its room, as a store, and the connection the rooms hold it as. */
function opening() {
	const stay = store<RoomConnectionState>({ phase: 'connecting' });
	return { stay, connection: stay as unknown as RoomConnection };
}

const inRoom = (connection: RoomConnection): RoomsState => ({
	kind: 'room',
	room: ROOM,
	way: 'code',
	connection,
});

/** The levels followed, every one they told, and the session, the rooms and a stay to move them. */
function setup(level = 3) {
	const session = store<SessionState>(luna(level));
	const rooms = store<RoomsState>({ kind: 'finding', way: 'mine' });
	const levels = followLevels({ session, rooms });
	const told: ReadonlyMap<string, number>[] = [];
	levels.subscribe((now) => void told.push(now));
	const { stay, connection } = opening();
	return { session, rooms, levels, told, stay, enter: () => rooms.set(inRoom(connection)) };
}

const entries = (levels: ReadonlyMap<string, number> | undefined) => [...(levels ?? [])];

describe('levelsOf', () => {
	it('takes every player’s level from the room’s view, by id', () => {
		const levels = levelsOf(view([member(LUNA, 7), member('p-beto', 12)]), undefined);
		expect(entries(levels)).toEqual([
			[LUNA, 7],
			['p-beto', 12],
		]);
	});

	it('never takes a bot’s or the audience’s seat’s, nor a level the room doesn’t know', () => {
		const levels = levelsOf(
			view([member('p-beto', null), member('@bot:1', 20), member(AUDIENCE_SEAT, 20)]),
			undefined,
		);
		expect(entries(levels)).toEqual([]);
	});

	it('takes the player’s own from their session where the room doesn’t say it', () => {
		const user = luna(9)?.user;
		expect(entries(levelsOf(undefined, user))).toEqual([[LUNA, 9]]);
		expect(entries(levelsOf(view([member('p-beto', 12)]), user))).toEqual([
			['p-beto', 12],
			[LUNA, 9],
		]);
		expect(entries(levelsOf(view([member(LUNA, null)]), user))).toEqual([[LUNA, 9]]);
		// The room's is the one others see, newer than the session's after a game.
		expect(entries(levelsOf(view([member(LUNA, 10)]), user))).toEqual([[LUNA, 10]]);
	});
});

describe('followLevels', () => {
	it('out of a room, has the player’s own from their session, and none signed out', () => {
		const { session, told } = setup(6);
		expect(entries(told.at(-1))).toEqual([[LUNA, 6]]);
		session.set(luna(7));
		expect(entries(told.at(-1))).toEqual([[LUNA, 7]]);
		session.set(null);
		expect(entries(told.at(-1))).toEqual([]);
	});

	it('in a room, has the room’s, and a level that goes up in its view at once', () => {
		const { told, stay, enter } = setup();
		enter();
		stay.set({ phase: 'in', room: snapshot([member(LUNA, 4), member('p-beto', 9)]) });
		expect(entries(told.at(-1))).toEqual([
			[LUNA, 4],
			['p-beto', 9],
		]);
		stay.set({ phase: 'in', room: snapshot([member(LUNA, 4), member('p-beto', 10)]) });
		expect(entries(told.at(-1))).toEqual([
			[LUNA, 4],
			['p-beto', 10],
		]);
	});

	it('tells nothing new while the levels stay as they are', () => {
		const { told, stay, enter } = setup();
		enter();
		stay.set({ phase: 'in', room: snapshot([member(LUNA, 4), member('p-beto', 9)]) });
		const before = told.length;
		stay.set({ phase: 'in', room: snapshot([member(LUNA, 4), member('p-beto', 9)]) });
		stay.set({ phase: 'reconnecting', room: snapshot([member(LUNA, 4), member('p-beto', 9)]) });
		expect(told).toHaveLength(before);
	});

	it('keeps the room’s as the stay last had it once it’s over, and forgets them with the stay', () => {
		const { rooms, told, stay, enter } = setup(3);
		enter();
		stay.set({ phase: 'in', room: snapshot([member(LUNA, 4), member('p-beto', 9)]) });
		stay.set({ phase: 'out', exit: { why: 'closed', reason: 'replaced', code: 4009 } });
		expect(entries(told.at(-1))).toEqual([
			[LUNA, 4],
			['p-beto', 9],
		]);
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(entries(told.at(-1))).toEqual([[LUNA, 3]]);
		const next = opening();
		rooms.set(inRoom(next.connection));
		expect(entries(told.at(-1))).toEqual([[LUNA, 3]]);
	});
});

describe('a game’s avatars', () => {
	afterEach(() => provideLevels(undefined));

	const seat = (id: string): GameSeat => ({
		id,
		name: id.slice(2),
		avatar: null,
		character: { body: 'pink', accessory: 'none', accent: 'pink' },
		bot: id.startsWith('@bot:'),
		away: false,
	});
	const SEATS = [LUNA, 'p-beto', 'p-caro', 'p-dani', 'p-eva', '@bot:1'].map(seat);

	/**
	 * The ring each seat's face wears on a fake game's screen, its points sheet, as game-kit draws it
	 * for every game, in a Svelte tree of its own: by id, its colors, or null for none.
	 */
	function rings(): Map<string, string | null> {
		const html = render(ScoreSheet, {
			props: {
				kit: translator('en'),
				rows: SEATS.map((one, index) => ({ id: one.id, seat: one, name: one.name, total: index })),
				claimBack: () => () => {},
				onclose: () => {},
			},
		}).body;
		const items = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, item]) => item ?? '');
		expect(items).toHaveLength(SEATS.length);
		return new Map(
			SEATS.map(({ id }, index) => [
				id,
				/--ring-colors: ([^;"]*)/.exec(items[index] ?? '')?.[1] ?? null,
			]),
		);
	}

	it('wear their players’ rings, by the room’s levels, in a Svelte tree of the game’s own', () => {
		const { stay, enter, levels } = setup(3);
		provideLevels(levels);
		enter();
		const players = [
			member(LUNA, 4),
			member('p-beto', 5),
			member('p-caro', 10),
			member('p-dani', 15),
			member('p-eva', 20),
			member('@bot:1', null),
		];
		stay.set({ phase: 'in', room: snapshot(players) });
		const drawn = rings();
		expect(drawn.get(LUNA)).toBeNull();
		expect(drawn.get('@bot:1')).toBeNull();
		const ranked = ['p-beto', 'p-caro', 'p-dani', 'p-eva'].map((id) => drawn.get(id));
		for (const ring of ranked) expect(ring).toMatch(/^conic-gradient\(/);
		expect(new Set(ranked).size).toBe(4);

		// Luna goes up to level 10 in the room's view: she wears Caro's ring.
		stay.set({ phase: 'in', room: snapshot([member(LUNA, 10), ...players.slice(1)]) });
		expect(rings().get(LUNA)).toBe(drawn.get('p-caro'));
	});
});
