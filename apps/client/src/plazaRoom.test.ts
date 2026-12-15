import type { RoomConnection, RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type { Place, SeatRef, Walk } from '@partydita/plaza';
import { seatPlaces, standPlace } from '@partydita/plaza/seats';
import { strollAt } from '@partydita/plaza/stroll';
import {
	WALK_INTERVAL_MS,
	type Character,
	type GameState,
	type RoomPlayer,
	type RoomRef,
	type ServerMessage,
	type TimedWalk,
	type Walk as RoomWalk,
	type Welcome,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { botPlace } from './botWalks';
import { fakeCard } from './gameHost/fakeCard';
import type { GameRegistry } from './gameHost/registry';
import { createPlazaRoom, type RoomPlaza } from './plazaRoom';
import type { Roster } from './roster';
import type { RoomsState } from './rooms';

const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
/** The server's clock as each `welcome` comes. */
const SERVER_TIME = Date.UTC(2026, 10, 8, 12);
const SEAT: SeatRef = { table: 'games', seat: 0 };
const OTHER_SEAT: SeatRef = { table: 'games', seat: 1 };

const STANDING: Walk = { kind: 'standing', at: { x: 0, z: 9 } };
const sitting = (seat: SeatRef): Walk => ({ kind: 'sitting', at: { x: 1, z: 2 }, seat });

/** Timers that run only when the test moves the time on, each at the time it's due. */
function fakeClock() {
	let now = 1_000;
	let last = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { at: now + ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	const next = (until: number) =>
		[...due].filter(([, timer]) => timer.at <= until).sort(([, a], [, b]) => a.at - b.at)[0];
	return {
		timers,
		now: () => now,
		advance(ms: number) {
			const until = now + ms;
			for (let found = next(until); found; found = next(until)) {
				const [id, timer] = found;
				due.delete(id);
				now = Math.max(now, timer.at);
				timer.run();
			}
			now = until;
		},
	};
}

const player = (id: string): RoomPlayer => ({
	id,
	name: id[0]!.toUpperCase() + id.slice(1),
	role: 'player',
	platform: id.startsWith('@bot') ? 'bot' : 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** The games the app has: the Impostor, at its table. Nothing here loads it. */
const GAMES: GameRegistry = {
	impostor: {
		name: { en: 'A game', es: '[es] A game', pt: '[pt] A game' },
		card: fakeCard(),
		load: () => new Promise(() => {}),
		available: true,
	},
};

/** The Impostor running, as the room's view has it. */
const IMPOSTOR: GameState = { id: 'impostor', phase: 'role_reveal', deadline: null, view: {} };

interface WelcomeOptions {
	readonly you?: string;
	readonly players?: readonly string[];
	readonly online?: readonly string[];
	readonly walks?: Record<string, TimedWalk>;
	readonly audience?: true;
	readonly game?: GameState;
}

function welcome({
	you = 'beto',
	players = ['ana', 'beto', 'cata'],
	online = players,
	walks,
	audience,
	game,
}: WelcomeOptions = {}): Welcome {
	return {
		t: 'welcome',
		you,
		seq: 1,
		serverTime: SERVER_TIME,
		view: {
			id: 'room-1',
			code: ROOM.code,
			seq: 1,
			step: 0,
			hostId: players[0] ?? null,
			players: players.map(player),
			contentLocale: 'en',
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
		online,
		...(walks === undefined ? {} : { walks }),
		...(audience === undefined ? {} : { audience: { points: 0 } }),
	};
}

/**
 * A room connection that the test drives. As the real one does, it tells its new state before the
 * message that brought it, takes the player's walks only while they're in, and estimates the
 * server's clock from the first `welcome` on, here as `serverNow` says.
 */
function fakeConnection(serverNow: () => number) {
	let state: RoomConnectionState = { phase: 'connecting' };
	let room: RoomSnapshot | undefined;
	let welcomed = false;
	const runs = new Set<(state: RoomConnectionState) => void>();
	const listeners = new Set<(message: ServerMessage) => void>();
	const sent: RoomWalk[] = [];
	let relay: ((walk: RoomWalk) => void) | undefined;
	const set = (next: RoomConnectionState): void => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	const connection: RoomConnection = {
		subscribe(run) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		get state() {
			return state;
		},
		walks: new Map(),
		onMessage(listener) {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		send: () => false,
		// Following the room acts on nothing: an action never settles here.
		act: () => new Promise(() => {}),
		clock: { now: () => (welcomed ? serverNow() : null) },
		walk(walk) {
			if (state.phase !== 'in') return false;
			sent.push(walk);
			relay?.(walk);
			return true;
		},
		moment: () => false,
		toys: null,
		checkNow() {},
		join() {},
		retry() {},
		leave() {},
	};
	const receive = (message: ServerMessage): void => {
		if (message.t === 'welcome') {
			const { you, seq, view, online } = message;
			welcomed = true;
			room = { you, seq, view, private: null, online };
			if (message.audience) room = { ...room, audience: message.audience };
			set({ phase: 'in', room });
		} else if (room && message.t === 'state') {
			room = { ...room, seq: message.seq, view: message.view };
			set({ phase: 'in', room });
		} else if (room && message.t === 'presence') {
			room = { ...room, online: message.online };
			set({ phase: 'in', room });
		}
		for (const listener of [...listeners]) listener(message);
	};
	return {
		connection,
		sent,
		receive,
		/** A `state` with the room's members, the player's id still theirs. */
		members(players: readonly string[]) {
			if (!room) throw new Error('Not in the room');
			const view = { ...room.view, seq: room.seq + 1, players: players.map(player) };
			receive({ t: 'state', seq: room.seq + 1, cid: null, by: null, events: [], view });
		},
		/** A `state` with each member's character key, as the room has them, by id. */
		characters(keys: Readonly<Record<string, string | null>>) {
			if (!room) throw new Error('Not in the room');
			const players = room.view.players.map((p) => ({
				...p,
				character: keys[p.id] ?? p.character,
			}));
			const view = { ...room.view, seq: room.seq + 1, players };
			receive({ t: 'state', seq: room.seq + 1, cid: null, by: null, events: [], view });
		},
		/** A `state` with those of `ids` on Partydita's team, and nobody else. */
		team(ids: readonly string[]) {
			if (!room) throw new Error('Not in the room');
			const players = room.view.players.map((p): RoomPlayer => {
				const { id, name, role, platform, avatar, character, level } = p;
				const plain = { id, name, role, platform, avatar, character, level };
				return ids.includes(id) ? { ...plain, team: true } : plain;
			});
			const view = { ...room.view, seq: room.seq + 1, players };
			receive({ t: 'state', seq: room.seq + 1, cid: null, by: null, events: [], view });
		},
		/** A `state` with `id` hosting the room, or nobody, and public from then on with `open`. */
		host(id: string | null, open = false) {
			if (!room) throw new Error('Not in the room');
			const hosted = { ...room.view, seq: room.seq + 1, hostId: id };
			const view = open ? { ...hosted, public: true as const } : hosted;
			receive({ t: 'state', seq: room.seq + 1, cid: null, by: null, events: [], view });
		},
		/** A `state` with `game` running, or none. */
		game(game: GameState | null) {
			if (!room) throw new Error('Not in the room');
			const view = { ...room.view, seq: room.seq + 1, game };
			receive({ t: 'state', seq: room.seq + 1, cid: null, by: null, events: [], view });
		},
		/** Another member's walk, as the room passes it on. */
		walk(id: string, walk: RoomWalk) {
			receive({ t: 'walk', id, ...walk });
		},
		/** The socket dropped, and the room opens again. */
		drop() {
			if (room) set({ phase: 'reconnecting', room });
		},
		/** The stay is over. */
		end() {
			room = undefined;
			set({ phase: 'out', exit: { why: 'gone' } });
		},
		/** The stay stopped, as another device took the room over, and its pause opens it again. */
		stop() {
			set({ phase: 'out', exit: { why: 'closed', reason: 'replaced', code: 4009 } });
			set({ phase: 'connecting' });
		},
		/** Passes each walk the player sends to `to`. */
		relayTo(to: (walk: RoomWalk) => void) {
			relay = to;
		},
		listening: () => runs.size + listeners.size,
	};
}

/** The rooms' state, which the test sets. */
function fakeRooms() {
	let state: RoomsState = { kind: 'finding', way: 'mine' };
	const runs = new Set<(state: RoomsState) => void>();
	return {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		set(next: RoomsState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

type Move = readonly ['move', string, Walk, number | undefined];

type Call =
	| readonly ['set', string, string, boolean]
	| Move
	| readonly ['remove', string]
	| readonly ['changeSeat'];

/** A member's latest walk as a plaza was told it, and when, on the screen's clock. */
interface Moved {
	readonly walk: Walk;
	readonly since: number;
	readonly when: number;
}

/**
 * A plaza that records what it's told, with the player's walk `start` until the test reports, and
 * each member's latest walk with when it came, on the screen's clock, `now`.
 */
function fakePlaza(start: Walk = STANDING, now: () => number = () => 0) {
	const calls: Call[] = [];
	// Each member's character, as the plaza was last told it.
	const characters = new Map<string, Character | null>();
	const latest = new Map<string, Moved>();
	// Whether each member gives their seat up to the player, as the plaza was last told it.
	const givesUp = new Map<string, boolean | undefined>();
	// Whether each member strolls on their own, off the tables' seats, as the plaza was last told it.
	const strolls = new Map<string, boolean | undefined>();
	// Whether the plaza's walkers stay as they are for each member, as the plaza was last told it.
	const spares = new Map<string, boolean | undefined>();
	// The mark by each member's name, and the icon before it, as the plaza was last told them.
	const marks = new Map<string, string | undefined>();
	const icons = new Map<string, string | undefined>();
	let walk = start;
	// The room's order, as the plaza was last told it.
	let order: readonly string[] = [];
	const listeners = new Set<(walk: Walk) => void>();
	const plaza: RoomPlaza = {
		onWalk(listener) {
			listener(walk);
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		setMember: (id, member) => {
			calls.push(['set', id, member.name, member.away]);
			characters.set(id, member.character);
			givesUp.set(id, member.givesUpSeat);
			strolls.set(id, member.strolls);
			spares.set(id, member.sparesWalkers);
			marks.set(id, member.mark);
			icons.set(id, member.icon);
		},
		moveMember: (id, moved, since) => {
			calls.push(['move', id, moved, since]);
			latest.set(id, { walk: moved, since: since ?? 0, when: now() });
		},
		removeMember: (id) => void calls.push(['remove', id]),
		changeSeat: () => void calls.push(['changeSeat']),
		setOrder: (ids) => {
			order = ids;
		},
	};
	return {
		plaza,
		calls,
		order: () => order,
		characters,
		latest,
		givesUp,
		strolls,
		spares,
		marks,
		icons,
		/** The player's walk changes, as the plaza tells it. */
		report(next: Walk) {
			walk = next;
			for (const listener of [...listeners]) listener(next);
		},
		listening: () => listeners.size,
		/** What it was told since the last time this was asked. */
		take(): Call[] {
			return calls.splice(0);
		},
	};
}

/**
 * One screen, whose estimate of the server's clock starts at `serverStart`, as its own clock does
 * at 1 000.
 */
function setup(serverStart = SERVER_TIME) {
	const clock = fakeClock();
	const rooms = fakeRooms();
	const plazaRoom = createPlazaRoom({
		rooms,
		timers: clock.timers,
		now: clock.now,
		games: GAMES,
		teamMark: () => 'DEV',
	});
	const rosters: Roster[] = [];
	plazaRoom.subscribe((roster) => rosters.push(roster));
	const serverNow = (): number => serverStart + clock.now() - 1_000;
	/** The player gets into a room: its connection, still opening. */
	const enter = () => {
		const room = fakeConnection(serverNow);
		rooms.set({ kind: 'room', room: ROOM, way: 'code', connection: room.connection });
		return room;
	};
	return { clock, rooms, plazaRoom, rosters, enter, serverNow };
}

const walking = (to: number): RoomWalk => ({ pos: [0, 0], to: [to, 0] });
const timed = (walk: RoomWalk, msAgo: number): TimedWalk => ({ ...walk, at: SERVER_TIME - msAgo });

describe('createPlazaRoom: the room’s members', () => {
	it('draws the others in the room’s order, each placed by their walk in the same task', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ online: ['ana', 'beto'], walks: { ana: timed(walking(5), 2_000) } }));
		// Cata, away, has no walk yet: the plaza puts her at the entrance, dimmed.
		expect(plaza.take()).toEqual([
			['set', 'ana', 'Ana', false],
			['set', 'cata', 'Cata', true],
			['move', 'ana', { kind: 'walking', at: { x: 0, z: 0 }, to: { x: 5, z: 0 } }, 2],
		]);
	});

	it('draws each in the character they chose, else none, and a new one at once', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', 'beto', 'cata', 'dani', '@bot:1'] }));
		plaza.take();
		room.characters({ ana: 'mint.cap.dark', dani: 'purple.bow.white' });
		// Ana chose hers. Cata hasn't, and Dani's is one this app can't draw: each wears their id's.
		expect(plaza.take()).toEqual([['set', 'ana', 'Ana', false]]);
		expect(Object.fromEntries(plaza.characters)).toEqual({
			ana: { body: 'mint', accessory: 'cap', accent: 'dark' },
			cata: null,
			dani: null,
			'@bot:1': null,
		});
		room.characters({ ana: 'mint.none.dark' });
		expect(plaza.take()).toEqual([['set', 'ana', 'Ana', false]]);
		expect(plaza.characters.get('ana')).toEqual({
			body: 'mint',
			accessory: 'none',
			accent: 'dark',
		});
		// The same character again tells the plaza nothing.
		room.characters({ ana: 'mint.none.dark' });
		expect(plaza.take()).toEqual([]);
	});

	it('marks the name of each on Partydita’s team with the team’s words, as the room says it', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', 'beto', 'cata'] }));
		plaza.take();
		expect([...plaza.marks.values()]).toEqual([undefined, undefined]);
		room.team(['cata', 'beto']);
		// The player is never drawn as a member, the mark or not.
		expect(plaza.take()).toEqual([['set', 'cata', 'Cata', false]]);
		expect(Object.fromEntries(plaza.marks)).toEqual({ ana: undefined, cata: 'DEV' });
		// The same again tells the plaza nothing; off the team, the mark goes.
		room.team(['cata', 'beto']);
		expect(plaza.take()).toEqual([]);
		room.team([]);
		expect(plaza.take()).toEqual([['set', 'cata', 'Cata', false]]);
		expect(plaza.marks.get('cata')).toBeUndefined();
	});

	it('crowns the host’s name, with the team’s mark too, and moves the crown with the role', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', 'beto', 'cata'] }));
		plaza.take();
		// Ana, first in the room, hosts it.
		expect(Object.fromEntries(plaza.icons)).toEqual({ ana: 'crown', cata: undefined });
		room.team(['ana']);
		expect(plaza.marks.get('ana')).toBe('DEV');
		expect(plaza.icons.get('ana')).toBe('crown');
		plaza.take();
		room.host('cata');
		expect(plaza.take()).toEqual([
			['set', 'ana', 'Ana', false],
			['set', 'cata', 'Cata', false],
		]);
		expect(Object.fromEntries(plaza.icons)).toEqual({ ana: undefined, cata: 'crown' });
		// The player is never drawn as a member, crowned or not.
		room.host('beto');
		expect(Object.fromEntries(plaza.icons)).toEqual({ ana: undefined, cata: undefined });
	});

	it('crowns nobody in a public room', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', 'beto', 'cata'] }));
		room.host('ana', true);
		expect(Object.fromEntries(plaza.icons)).toEqual({ ana: undefined, cata: undefined });
	});

	it('never draws the player as a member, nor moves them by a walk with their id', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ walks: { beto: timed(walking(5), 0) } }));
		room.walk('beto', walking(3));
		expect(plaza.calls.some((call) => call[1] === 'beto')).toBe(false);
	});

	it('moves a member by each walk that comes, as it comes', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome());
		plaza.take();
		room.walk('ana', { pos: [1, 2], dir: 90 });
		room.walk('cata', { pos: [3, 4] });
		expect(plaza.take()).toEqual([
			['move', 'ana', { kind: 'steered', at: { x: 1, z: 2 }, heading: 90 }, 0],
			['move', 'cata', { kind: 'standing', at: { x: 3, z: 4 } }, 0],
		]);
	});

	it('dims a member who goes away, and brightens them once they’re back', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome());
		plaza.take();
		room.receive({ t: 'presence', online: ['beto', 'cata'] });
		room.receive({ t: 'presence', online: ['ana', 'beto', 'cata'] });
		expect(plaza.take()).toEqual([
			['set', 'ana', 'Ana', true],
			['set', 'ana', 'Ana', false],
		]);
	});

	it('takes out a member who left, adds one who came, and tells nobody else again', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome());
		plaza.take();
		room.receive({ t: 'presence', online: ['ana', 'beto', 'cata', 'dani'] });
		room.members(['ana', 'beto', 'dani']);
		expect(plaza.take()).toEqual([
			['remove', 'cata'],
			['set', 'dani', 'Dani', false],
		]);
	});

	it('tells the plaza the room’s order, the player’s place in it and the bots’ included', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', 'beto', 'cata', '@bot:1'] }));
		expect(plaza.order()).toEqual(['ana', 'beto', 'cata', '@bot:1']);
		room.members(['beto', 'dani', 'ana']);
		expect(plaza.order()).toEqual(['beto', 'dani', 'ana']);
		// A plaza drawn later is told it too.
		const later = fakePlaza();
		plazaRoom.attach(later.plaza);
		expect(later.order()).toEqual(['beto', 'dani', 'ana']);
	});

	it('forgets the walk of a member who left, so they come back at the entrance', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome());
		room.walk('cata', walking(4));
		room.members(['ana', 'beto']);
		plaza.take();
		room.members(['ana', 'beto', 'cata']);
		expect(plaza.take()).toEqual([['set', 'cata', 'Cata', false]]);
	});

	it('places a member whose walk came before they were in the room’s view', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome());
		plaza.take();
		room.receive({ t: 'presence', online: ['ana', 'beto', 'cata', 'dani'] });
		room.walk('dani', walking(2));
		expect(plaza.take()).toEqual([]);
		room.members(['ana', 'beto', 'cata', 'dani']);
		expect(plaza.take()).toEqual([
			['set', 'dani', 'Dani', false],
			['move', 'dani', { kind: 'walking', at: { x: 0, z: 0 }, to: { x: 2, z: 0 } }, 0],
		]);
	});
});

describe('createPlazaRoom: a plaza drawn, replaced or let go', () => {
	it('places the members in a plaza drawn after the room, where their walks have taken them', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome({ walks: { ana: timed(walking(5), 1_000) } }));
		clock.advance(3_000);
		room.walk('cata', walking(7));
		clock.advance(500);
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		expect(plaza.take()).toEqual([
			['set', 'ana', 'Ana', false],
			['move', 'ana', { kind: 'walking', at: { x: 0, z: 0 }, to: { x: 5, z: 0 } }, 4.5],
			['set', 'cata', 'Cata', false],
			['move', 'cata', { kind: 'walking', at: { x: 0, z: 0 }, to: { x: 7, z: 0 } }, 0.5],
		]);
	});

	it('draws the room in a plaza that replaces another, and leaves the one before alone', () => {
		const { plazaRoom, enter } = setup();
		const before = fakePlaza();
		plazaRoom.attach(before.plaza);
		const room = enter();
		room.receive(welcome());
		before.take();
		const after = fakePlaza();
		plazaRoom.attach(after.plaza);
		room.walk('ana', walking(3));
		expect(before.listening()).toBe(0);
		expect(before.take()).toEqual([]);
		expect(after.take()).toEqual([
			['set', 'ana', 'Ana', false],
			['set', 'cata', 'Cata', false],
			['move', 'ana', { kind: 'walking', at: { x: 0, z: 0 }, to: { x: 3, z: 0 } }, 0],
		]);
	});

	it('tells a plaza let go nothing more, and sends none of its walks', () => {
		const { plazaRoom, enter, clock } = setup();
		const plaza = fakePlaza();
		const release = plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome());
		plaza.take();
		release();
		clock.advance(WALK_INTERVAL_MS);
		const sent = room.sent.length;
		room.walk('ana', walking(3));
		room.members(['ana', 'beto']);
		room.receive(welcome());
		clock.advance(60_000);
		expect(plaza.take()).toEqual([]);
		expect(plaza.listening()).toBe(0);
		expect(room.sent).toHaveLength(sent);
	});

	it('lets a plaza go only once, without letting go of the one that replaced it', () => {
		const { plazaRoom, enter } = setup();
		const before = fakePlaza();
		const release = plazaRoom.attach(before.plaza);
		const after = fakePlaza();
		plazaRoom.attach(after.plaza);
		release();
		const room = enter();
		room.receive(welcome());
		expect(after.take()).toHaveLength(2);
		expect(after.listening()).toBe(1);
	});
});

describe('createPlazaRoom: the room changing or ending', () => {
	it('takes every member out when the stay ends, and draws the next room’s', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const first = enter();
		first.receive(welcome());
		plaza.take();
		first.end();
		expect(plaza.take()).toEqual([
			['remove', 'ana'],
			['remove', 'cata'],
		]);
		const second = enter();
		second.receive(welcome({ players: ['beto', 'eli'] }));
		expect(plaza.take()).toEqual([['set', 'eli', 'Eli', false]]);
		expect(first.listening()).toBe(0);
	});

	it('takes every member out when the player leaves the room', () => {
		const { plazaRoom, enter, rooms } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome());
		plaza.take();
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(plaza.take()).toEqual([
			['remove', 'ana'],
			['remove', 'cata'],
		]);
		room.walk('ana', walking(1));
		expect(plaza.take()).toEqual([]);
		expect(room.listening()).toBe(0);
	});

	it('keeps the members while the room opens again, and one missing from its new welcome', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ walks: { ana: timed(walking(5), 0) } }));
		plaza.take();
		room.drop();
		expect(plaza.take()).toEqual([]);
		room.receive(welcome({ walks: { cata: timed(walking(6), 0) } }));
		expect(plaza.take()).toEqual([
			['move', 'cata', { kind: 'walking', at: { x: 0, z: 0 }, to: { x: 6, z: 0 } }, 0],
		]);
		// Drawn again, Ana is still where her last walk took her.
		const again = fakePlaza();
		plazaRoom.attach(again.plaza);
		expect(again.take()).toContainEqual([
			'move',
			'ana',
			{ kind: 'walking', at: { x: 0, z: 0 }, to: { x: 5, z: 0 } },
			0,
		]);
	});
});

describe('createPlazaRoom: a stay that stopped', () => {
	it('keeps the members where they were under the pause, and the room’s new welcome after it', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ walks: { ana: timed(walking(5), 0) } }));
		const roster = plazaRoom.roster;
		plaza.take();
		room.stop();
		expect(plaza.take()).toEqual([]);
		expect(plazaRoom.roster).toBe(roster);
		room.receive(welcome({ walks: { cata: timed(walking(6), 0) } }));
		expect(plaza.take()).toEqual([
			['move', 'cata', { kind: 'walking', at: { x: 0, z: 0 }, to: { x: 6, z: 0 } }, 0],
		]);
	});

	it('stops the bots where they are under the pause', () => {
		const { ana, advance } = botsRoom();
		advance(1_000);
		ana.room.stop();
		const calls = ana.plaza.calls.length;
		advance(60_000);
		expect(ana.plaza.calls.length).toBe(calls);
	});
});

describe('createPlazaRoom: the player’s walks', () => {
	it('sends where the player is once the room welcomes them, and only once', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		plazaRoom.attach(fakePlaza().plaza);
		expect(room.sent).toEqual([]);
		room.receive(welcome());
		clock.advance(60_000);
		expect(room.sent).toEqual([{ pos: [0, 9] }]);
	});

	it('sends where the player is at once in a plaza drawn in the room', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		room.receive(welcome());
		plazaRoom.attach(fakePlaza().plaza);
		expect(room.sent).toEqual([{ pos: [0, 9] }]);
	});

	it('sends each change at the room’s pace, the latest always, and nothing while still', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		plaza.report({ kind: 'walking', at: { x: 0, z: 9 }, to: { x: 4, z: 4 } });
		clock.advance(100);
		plaza.report({ kind: 'steered', at: { x: 0, z: 8 }, heading: 270 });
		clock.advance(100);
		plaza.report({ kind: 'standing', at: { x: 0, z: 7 } });
		clock.advance(60_000);
		expect(room.sent).toEqual([{ pos: [0, 9] }, { pos: [0, 7] }]);
	});

	it('sends where the player is again after each welcome', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		plazaRoom.attach(fakePlaza().plaza);
		clock.advance(60_000);
		room.drop();
		room.receive(welcome());
		clock.advance(60_000);
		expect(room.sent).toEqual([{ pos: [0, 9] }, { pos: [0, 9] }]);
	});

	it('sends the next room where the player is once it welcomes them', () => {
		const { plazaRoom, enter, rooms, clock } = setup();
		plazaRoom.attach(fakePlaza().plaza);
		enter().receive(welcome());
		rooms.set({ kind: 'finding', way: 'mine' });
		clock.advance(60_000);
		const next = enter();
		next.receive(welcome());
		expect(next.sent).toEqual([{ pos: [0, 9] }]);
	});

	it('sends no walk from the audience, and draws nobody there, since the room passes it none', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome({ you: 'zoe', audience: true }));
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		plaza.report({ kind: 'standing', at: { x: 3, z: 3 } });
		clock.advance(60_000);
		expect(room.sent).toEqual([]);
		expect(plaza.take()).toEqual([]);
		expect(plazaRoom.roster).toEqual([]);
	});

	it('draws the room once it takes the player in from its audience, and sends their walks', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome({ you: 'zoe', audience: true }));
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		room.receive(welcome({ you: 'zoe', players: ['ana', 'zoe'] }));
		clock.advance(WALK_INTERVAL_MS);
		expect(plaza.take()).toEqual([['set', 'ana', 'Ana', false]]);
		expect(room.sent).toEqual([{ pos: [0, 9] }]);
		expect(plazaRoom.roster.map(({ id }) => id)).toEqual(['ana', 'zoe']);
	});
});

describe('createPlazaRoom: a seat taken twice', () => {
	it('moves the player when a member earlier in the room sits in their seat, once', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		room.receive(welcome());
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		plaza.report(sitting(SEAT));
		plaza.take();
		room.walk('ana', { pos: [1, 1], sit: { table: SEAT.table, seat: SEAT.seat } });
		room.receive({ t: 'presence', online: ['ana', 'beto'] });
		expect(plaza.take().filter(([kind]) => kind === 'changeSeat')).toHaveLength(1);
		// The plaza tells the new seat, which nobody earlier holds.
		plaza.report(sitting(OTHER_SEAT));
		room.walk('cata', { pos: [1, 1], sit: { table: SEAT.table, seat: SEAT.seat } });
		expect(plaza.take().filter(([kind]) => kind === 'changeSeat')).toEqual([]);
	});

	it('moves the player who sits where a member earlier already sits', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		room.receive(
			welcome({ walks: { ana: timed({ pos: [1, 1], sit: { table: 'games', seat: 0 } }, 0) } }),
		);
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		plaza.take();
		plaza.report(sitting(SEAT));
		expect(plaza.take()).toEqual([['changeSeat']]);
	});

	it('keeps the seat when the member who sits there too came later', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		room.receive(welcome({ you: 'ana' }));
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		plaza.report(sitting(SEAT));
		room.walk('beto', { pos: [1, 1], sit: { table: SEAT.table, seat: SEAT.seat } });
		expect(plaza.calls.some(([kind]) => kind === 'changeSeat')).toBe(false);
	});

	it('is settled the same way on both screens', () => {
		// Ana and Beto sit in the same seat at once, each on their own screen.
		const ana = setup();
		const beto = setup();
		const anaRoom = ana.enter();
		const betoRoom = beto.enter();
		anaRoom.relayTo((walk) => betoRoom.walk('ana', walk));
		betoRoom.relayTo((walk) => anaRoom.walk('beto', walk));
		anaRoom.receive(welcome({ you: 'ana', players: ['ana', 'beto'] }));
		betoRoom.receive(welcome({ you: 'beto', players: ['ana', 'beto'] }));
		const anaPlaza = fakePlaza();
		const betoPlaza = fakePlaza();
		ana.plazaRoom.attach(anaPlaza.plaza);
		beto.plazaRoom.attach(betoPlaza.plaza);
		ana.clock.advance(WALK_INTERVAL_MS);
		beto.clock.advance(WALK_INTERVAL_MS);
		anaPlaza.report(sitting(SEAT));
		betoPlaza.report(sitting(SEAT));
		// Ana came first and keeps it; Beto's plaza moves him to another seat, and tells it.
		expect(anaPlaza.calls.some(([kind]) => kind === 'changeSeat')).toBe(false);
		expect(betoPlaza.calls.filter(([kind]) => kind === 'changeSeat')).toHaveLength(1);
		betoPlaza.report(sitting(OTHER_SEAT));
		beto.clock.advance(WALK_INTERVAL_MS);
		expect(anaPlaza.calls.at(-1)).toEqual(['move', 'beto', sitting(OTHER_SEAT), 0]);
		expect(ana.plazaRoom.roster.map(({ table }) => table)).toEqual(['games', 'games']);
		expect(anaPlaza.calls.some(([kind]) => kind === 'changeSeat')).toBe(false);
	});
});

describe('createPlazaRoom: a game’s table', () => {
	it('keeps the player in their seat at the game’s table, whoever else sits there', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		room.receive(welcome({ game: IMPOSTOR }));
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		// Beto is second in the room, and the game seats him in the impostor table's seat 1.
		plaza.report(sitting(OTHER_SEAT));
		room.walk('ana', { pos: [1, 1], sit: { table: 'games', seat: 1 } });
		expect(plaza.calls.some(([kind]) => kind === 'changeSeat')).toBe(false);
	});

	it('moves the player at the game’s table to no other seat, even one a member earlier holds', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		room.receive(welcome({ game: IMPOSTOR }));
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		// On the way to the seat the game gives Beto, he passes through Ana's.
		plaza.report(sitting(SEAT));
		room.walk('ana', { pos: [1, 1], sit: { table: 'games', seat: 0 } });
		expect(plaza.calls.some(([kind]) => kind === 'changeSeat')).toBe(false);
	});
});

/**
 * Where a plaza draws each member by what it was told, as the plaza's own members do: placed by
 * the first walk after they're added, and once placed, held still while away, the latest walk that
 * comes meanwhile waiting until they're back.
 */
function drawnWalks(calls: readonly Call[]): ReadonlyMap<string, Walk> {
	const members = new Map<string, { away: boolean; walk?: Walk; waiting?: Walk }>();
	for (const call of calls) {
		if (call[0] === 'set') {
			const [, id, , away] = call;
			const member = members.get(id);
			if (!member) {
				members.set(id, { away });
				continue;
			}
			member.away = away;
			if (away || !member.waiting) continue;
			member.walk = member.waiting;
			delete member.waiting;
		} else if (call[0] === 'move') {
			const [, id, walk] = call;
			const member = members.get(id);
			if (member?.walk && member.away) member.waiting = walk;
			else if (member) member.walk = walk;
		} else if (call[0] === 'remove') {
			members.delete(call[1]);
		}
	}
	const drawn = new Map<string, Walk>();
	for (const [id, { walk }] of members) if (walk) drawn.set(id, walk);
	return drawn;
}

/** Where a seat is, as a walk that sits there has it. */
const seatedIn = (seat: SeatRef): Walk => ({
	kind: 'sitting',
	at: seatPlaces(seat.table)[seat.seat]!,
	seat,
});

describe('createPlazaRoom: a member away at a game’s table', () => {
	it('draws them in the seat the game gives them as the seats change, never in another’s', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza(sitting(impostor(2)));
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ you: 'cata', game: IMPOSTOR }));
		room.walk('beto', { pos: [1, 2], sit: { table: 'games', seat: 1 } });
		room.receive({ t: 'presence', online: ['ana', 'cata'] });
		expect(drawnWalks(plaza.calls).get('beto')).toEqual(sitting(impostor(1)));
		// Ana leaves: the game seats Beto, still away, in her seat, and the player in his.
		room.members(['beto', 'cata']);
		expect(drawnWalks(plaza.calls).get('beto')).toEqual(seatedIn(impostor(0)));
		// Every screen draws him there, a plaza drawn later too, and lists him at the table.
		const later = fakePlaza();
		plazaRoom.attach(later.plaza);
		expect(drawnWalks(later.calls).get('beto')).toEqual(seatedIn(impostor(0)));
		expect(plazaRoom.roster.find(({ id }) => id === 'beto')).toMatchObject({
			away: true,
			table: 'games',
		});
	});

	it('draws them in their seat as a game starts, out of the one they sat in before it', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ you: 'cata', online: ['ana', 'cata'] }));
		room.walk('beto', { pos: [1, 2], sit: { table: 'games', seat: 0 } });
		room.game(IMPOSTOR);
		// The game gives Ana the seat Beto sat in, and him the next one.
		expect(drawnWalks(plaza.calls).get('beto')).toEqual(seatedIn(impostor(1)));
	});

	it('draws them by their own walks again once they’re back', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		const walks = { beto: timed({ pos: [1, 2], sit: { table: 'games', seat: 0 } }, 0) };
		room.receive(welcome({ you: 'cata', online: ['ana', 'cata'], game: IMPOSTOR, walks }));
		expect(drawnWalks(plaza.calls).get('beto')).toEqual(seatedIn(impostor(1)));
		room.receive({ t: 'presence', online: ['ana', 'beto', 'cata'] });
		// Back, his own client tells where it has him, on his way from there to his seat.
		room.walk('beto', { pos: [1, 2], sit: { table: 'games', seat: 0 } });
		expect(drawnWalks(plaza.calls).get('beto')).toEqual(sitting(impostor(0)));
	});

	it('leaves them where they were away from the game’s seats, and once the game ends', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ you: 'cata', online: ['cata'] }));
		room.walk('ana', { pos: [3, 4] });
		room.walk('beto', { pos: [1, 2], sit: { table: 'games', seat: 2 } });
		// Outside a game, the room's order says who keeps a seat.
		room.members(['ana', 'beto', 'cata']);
		expect(drawnWalks(plaza.calls).get('beto')).toEqual(sitting(impostor(2)));
		room.game(IMPOSTOR);
		// Ana stands in the plaza, where she stays; Beto sits in the seat the game gives him.
		expect(drawnWalks(plaza.calls).get('ana')).toEqual({ kind: 'standing', at: { x: 3, z: 4 } });
		expect(drawnWalks(plaza.calls).get('beto')).toEqual(seatedIn(impostor(1)));
		const told = plaza.calls.length;
		room.game(null);
		expect(plaza.calls.slice(told).filter(([kind]) => kind !== 'set')).toEqual([]);
	});
});

// Each member as the 2D plaza lists them, Ana hosting, each with the initial for an avatar.
const ROSTER_ANA = {
	id: 'ana',
	name: 'Ana',
	avatar: null,
	host: true,
	crown: true,
	watching: false,
	you: false,
	team: false,
};
const ROSTER_BETO = {
	id: 'beto',
	name: 'Beto',
	avatar: null,
	host: false,
	crown: false,
	watching: false,
	you: true,
	team: false,
};
const ROSTER_CATA = {
	id: 'cata',
	name: 'Cata',
	avatar: null,
	host: false,
	crown: false,
	watching: false,
	you: false,
	team: false,
};

describe('createPlazaRoom: who’s in the room, for the 2D plaza', () => {
	it('lists each member and the table they sit at, told only when that changes', () => {
		const { enter, rosters } = setup();
		const room = enter();
		room.receive(welcome({ online: ['ana', 'beto'] }));
		room.walk('ana', walking(1));
		room.walk('ana', walking(2));
		room.walk('ana', { pos: [1, 1], sit: { table: 'games', seat: 2 } });
		room.walk('ana', { pos: [1, 1], sit: { table: 'games', seat: 2 } });
		expect(rosters).toEqual([
			[],
			[
				{ ...ROSTER_ANA, away: false, table: null },
				{ ...ROSTER_BETO, away: false, table: null },
				{ ...ROSTER_CATA, away: true, table: null },
			],
			[
				{ ...ROSTER_ANA, away: false, table: 'games' },
				{ ...ROSTER_BETO, away: false, table: null },
				{ ...ROSTER_CATA, away: true, table: null },
			],
		]);
	});

	it('lists nobody once the stay is over', () => {
		const { enter, plazaRoom } = setup();
		const room = enter();
		room.receive(welcome());
		room.end();
		expect(plazaRoom.roster).toEqual([]);
	});
});

/** Where the 2D plaza seats the player, as the room is told it. */
const flatSitWalk = ({ table, seat }: SeatRef): RoomWalk => {
	const at = seatPlaces(table)[seat]!;
	return { pos: [at.x, at.z], sit: { table, seat } };
};
/** Where it stands them up. */
const flatStandWalk = ({ table, seat }: SeatRef): RoomWalk => {
	const at = seatPlaces(table)[seat]!;
	return { pos: [at.x, at.z] };
};
const impostor = (seat: number): SeatRef => ({ table: 'games', seat });
const trivia = (seat: number): SeatRef => ({ table: 'games', seat });

/**
 * Ana and Beto in one room, in that order, each on their own screen, whose walks reach the other
 * only on `deliver()`, so that both can do something at once.
 */
function twoScreens() {
	const ana = setup();
	const beto = setup();
	const anaRoom = ana.enter();
	const betoRoom = beto.enter();
	const toBeto: RoomWalk[] = [];
	const toAna: RoomWalk[] = [];
	anaRoom.relayTo((walk) => toBeto.push(walk));
	betoRoom.relayTo((walk) => toAna.push(walk));
	anaRoom.receive(welcome({ you: 'ana', players: ['ana', 'beto'] }));
	betoRoom.receive(welcome({ you: 'beto', players: ['ana', 'beto'] }));
	return {
		ana: { ...ana, room: anaRoom },
		beto: { ...beto, room: betoRoom },
		/** Every walk on its way gets there, and the room's pace lets the ones it sets off out. */
		deliver() {
			for (let round = 0; round < 5; round++) {
				for (const walk of toBeto.splice(0)) betoRoom.walk('ana', walk);
				for (const walk of toAna.splice(0)) anaRoom.walk('beto', walk);
				ana.clock.advance(WALK_INTERVAL_MS);
				beto.clock.advance(WALK_INTERVAL_MS);
			}
		},
	};
}

describe('createPlazaRoom: the 2D plaza in place of the 3D one', () => {
	it('sits the player in the best framed seat nobody holds, at its place, and tells the room', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		room.receive(welcome({ walks: { ana: timed(flatSitWalk(impostor(0)), 0) } }));
		plazaRoom.setFlat(null);
		expect(room.sent).toEqual([]);
		plazaRoom.setFlat('games');
		expect(room.sent).toEqual([flatSitWalk(impostor(1))]);
		expect(plazaRoom.roster.find(({ you }) => you)?.table).toBe('games');
	});

	it('stands the player up where they sat once they’re back in the plaza', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		plazaRoom.setFlat(null);
		plazaRoom.setFlat('games');
		clock.advance(WALK_INTERVAL_MS);
		plazaRoom.setFlat(null);
		clock.advance(WALK_INTERVAL_MS);
		expect(room.sent).toEqual([flatSitWalk(trivia(0)), flatStandWalk(trivia(0))]);
		expect(plazaRoom.roster.find(({ you }) => you)?.table).toBeNull();
	});

	it('tells the same place once, however often it’s told', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		plazaRoom.setFlat('games');
		plazaRoom.setFlat('games');
		clock.advance(60_000);
		expect(room.sent).toEqual([flatSitWalk(trivia(0))]);
	});

	it('sits nobody at a table whose every seat is held, and stands nobody up after', () => {
		const { plazaRoom, enter, clock } = setup();
		const others = seatPlaces('games').map((_, seat) => `m${seat}`);
		const walks = Object.fromEntries(
			others.map((id, seat) => [id, timed(flatSitWalk(trivia(seat)), 0)]),
		);
		const room = enter();
		room.receive(welcome({ players: ['beto', ...others], walks }));
		plazaRoom.setFlat('games');
		plazaRoom.setFlat(null);
		clock.advance(60_000);
		expect(room.sent).toEqual([]);
		expect(plazaRoom.roster.find(({ you }) => you)?.table).toBeNull();
	});

	it('shows the player seated, then standing, on the others’ 3D plazas and in their lists', () => {
		const { ana, beto, deliver } = twoScreens();
		const anaPlaza = fakePlaza();
		ana.plazaRoom.attach(anaPlaza.plaza);
		beto.plazaRoom.setFlat(null);
		deliver();
		anaPlaza.take();
		beto.plazaRoom.setFlat('games');
		deliver();
		const seat: SeatRef = { table: 'games', seat: 0 };
		const place = seatPlaces('games')[0];
		expect(anaPlaza.take()).toEqual([['move', 'beto', { kind: 'sitting', at: place, seat }, 0]]);
		expect(ana.plazaRoom.roster.map(({ table }) => table)).toEqual([null, 'games']);
		beto.plazaRoom.setFlat(null);
		deliver();
		expect(anaPlaza.take()).toEqual([['move', 'beto', { kind: 'standing', at: place }, 0]]);
		expect(ana.plazaRoom.roster.map(({ table }) => table)).toEqual([null, null]);
	});

	it('keeps the seat the room has the player in when the plaza that sat them is let go', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		const plaza = fakePlaza();
		const release = plazaRoom.attach(plaza.plaza);
		clock.advance(WALK_INTERVAL_MS);
		plaza.report(sitting(impostor(3)));
		clock.advance(WALK_INTERVAL_MS);
		// Its context lost for good at the table, the table's panel shows over the 2D plaza.
		release();
		plazaRoom.setFlat('games');
		clock.advance(WALK_INTERVAL_MS);
		expect(room.sent.at(-1)).toEqual(flatSitWalk(impostor(3)));
	});

	it('keeps a plaza hidden behind it from telling the room, which then hears where it has them', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		clock.advance(WALK_INTERVAL_MS);
		// Too slow, it hid itself in the plaza, and the 2D plaza shows.
		plazaRoom.setFlat(null);
		plaza.report({ kind: 'standing', at: { x: 4, z: 4 } });
		plazaRoom.setFlat('games');
		clock.advance(WALK_INTERVAL_MS);
		plazaRoom.setFlat(null);
		clock.advance(WALK_INTERVAL_MS);
		// Shown again, it walks the player from where it has them.
		plazaRoom.setFlat(undefined);
		clock.advance(WALK_INTERVAL_MS);
		expect(room.sent).toEqual([
			{ pos: [0, 9] },
			flatSitWalk(trivia(0)),
			flatStandWalk(trivia(0)),
			{ pos: [4, 4] },
		]);
	});

	it('keeps its walk when the plaza behind it is let go, and tells it again after a welcome', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		const release = plazaRoom.attach(fakePlaza().plaza);
		plazaRoom.setFlat(null);
		plazaRoom.setFlat('games');
		clock.advance(WALK_INTERVAL_MS);
		// Turned off while it hid itself: the 2D plaza goes on showing.
		release();
		room.drop();
		room.receive(welcome());
		clock.advance(WALK_INTERVAL_MS);
		expect(room.sent).toEqual([{ pos: [0, 9] }, flatSitWalk(trivia(0)), flatSitWalk(trivia(0))]);
		expect(plazaRoom.roster.find(({ you }) => you)?.table).toBe('games');
	});

	it('forgets the walk of a plaza hidden behind it once that plaza is let go', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		const release = plazaRoom.attach(fakePlaza().plaza);
		plazaRoom.setFlat(null);
		release();
		room.drop();
		room.receive(welcome());
		clock.advance(60_000);
		expect(room.sent).toEqual([{ pos: [0, 9] }]);
		expect(plazaRoom.roster.find(({ you }) => you)?.table).toBeNull();
	});

	it('tells nothing once it no longer shows, until a plaza is drawn', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		plazaRoom.setFlat(null);
		// Turned on: the 3D plaza loads.
		plazaRoom.setFlat(undefined);
		clock.advance(60_000);
		expect(room.sent).toEqual([]);
		plazaRoom.attach(fakePlaza().plaza);
		expect(room.sent).toEqual([{ pos: [0, 9] }]);
	});
});

describe('createPlazaRoom: a seat taken twice, by a player in the 2D plaza', () => {
	it('takes another seat free there itself when a member earlier sits in the player’s', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		plazaRoom.setFlat('games');
		room.walk('cata', { pos: [1, 1], sit: { table: 'games', seat: 1 } });
		room.walk('ana', { pos: [1, 1], sit: { table: 'games', seat: 0 } });
		clock.advance(WALK_INTERVAL_MS);
		expect(room.sent).toEqual([flatSitWalk(impostor(0)), flatSitWalk(impostor(2))]);
		// Someone later sitting there too changes nothing.
		room.walk('cata', { pos: [1, 1], sit: { table: 'games', seat: 2 } });
		clock.advance(60_000);
		expect(room.sent).toEqual([flatSitWalk(impostor(0)), flatSitWalk(impostor(2))]);
	});

	it('stands the player up where they sat when every other seat there is held', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		const others = Array.from({ length: seatPlaces('games').length - 1 }, (_, i) => `other-${i}`);
		room.receive(welcome({ players: ['ana', 'beto', ...others] }));
		plazaRoom.setFlat('games');
		others.forEach((id, i) => room.walk(id, { pos: [1, 1], sit: { table: 'games', seat: i + 1 } }));
		room.walk('ana', { pos: [1, 1], sit: { table: 'games', seat: 0 } });
		clock.advance(60_000);
		expect(room.sent).toEqual([flatSitWalk(trivia(0)), flatStandWalk(trivia(0))]);
		expect(plazaRoom.roster.find(({ you }) => you)?.table).toBeNull();
	});

	it('ends in two seats on both screens when the 2D player is later than a 3D one', () => {
		const { ana, beto, deliver } = twoScreens();
		const anaPlaza = fakePlaza();
		ana.plazaRoom.attach(anaPlaza.plaza);
		beto.plazaRoom.setFlat(null);
		deliver();
		// At once, before either hears of the other.
		anaPlaza.report(sitting(impostor(0)));
		beto.plazaRoom.setFlat('games');
		deliver();
		expect(anaPlaza.calls.some(([kind]) => kind === 'changeSeat')).toBe(false);
		expect(beto.room.sent).toEqual([flatSitWalk(impostor(0)), flatSitWalk(impostor(1))]);
		expect(anaPlaza.calls.at(-1)).toEqual([
			'move',
			'beto',
			{ kind: 'sitting', at: seatPlaces('games')[1], seat: impostor(1) },
			0,
		]);
		expect(ana.plazaRoom.roster.map(({ table }) => table)).toEqual(['games', 'games']);
		expect(beto.plazaRoom.roster.map(({ table }) => table)).toEqual(['games', 'games']);
	});

	it('ends in two seats on both screens when the 2D player is earlier than a 3D one', () => {
		const { ana, beto, deliver } = twoScreens();
		const betoPlaza = fakePlaza();
		beto.plazaRoom.attach(betoPlaza.plaza);
		ana.plazaRoom.setFlat(null);
		deliver();
		ana.plazaRoom.setFlat('games');
		betoPlaza.report(sitting(impostor(0)));
		deliver();
		expect(betoPlaza.calls.filter(([kind]) => kind === 'changeSeat')).toHaveLength(1);
		// Beto's plaza walks him to another seat, and tells it.
		betoPlaza.report(sitting(impostor(1)));
		deliver();
		expect(ana.room.sent).toEqual([flatSitWalk(impostor(0))]);
		expect(beto.room.sent.at(-1)).toEqual({ pos: [1, 2], sit: impostor(1) });
		expect(betoPlaza.calls.filter(([kind]) => kind === 'changeSeat')).toHaveLength(1);
	});

	it('ends in two seats on both screens when both are in the 2D plaza', () => {
		const { ana, beto, deliver } = twoScreens();
		ana.plazaRoom.setFlat('games');
		beto.plazaRoom.setFlat('games');
		deliver();
		const twentyOne = (seat: number): SeatRef => ({ table: 'games', seat });
		expect(ana.room.sent).toEqual([flatSitWalk(twentyOne(0))]);
		expect(beto.room.sent).toEqual([flatSitWalk(twentyOne(0)), flatSitWalk(twentyOne(1))]);
	});
});

describe('createPlazaRoom: the 2D plaza at a game’s table', () => {
	it('sits the player in their seat at the game’s table, whoever is drawn there', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		// The game seats Beto, second in the room, in seat 1, where Ana's walk still has her.
		room.receive(welcome({ game: IMPOSTOR, walks: { ana: timed(flatSitWalk(impostor(1)), 0) } }));
		plazaRoom.setFlat('games');
		expect(room.sent).toEqual([flatSitWalk(impostor(1))]);
	});

	it('moves the player to their seat as a game starts at the table they sit at', () => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		room.receive(welcome());
		plazaRoom.setFlat('games');
		clock.advance(WALK_INTERVAL_MS);
		room.game(IMPOSTOR);
		clock.advance(WALK_INTERVAL_MS);
		expect(room.sent).toEqual([flatSitWalk(impostor(0)), flatSitWalk(impostor(1))]);
	});
});

describe('createPlazaRoom: the 2D plaza past a game’s seats', () => {
	// As many play before Beto as the Impostor's table has seats, one for each of them, and none for
	// him.
	const SEATED = [
		'ana',
		...Array.from({ length: seatPlaces('games').length - 1 }, (_, i) => `player-${i}`),
	];

	it.each([
		['next to play', [...SEATED, 'beto']],
		['watching after those who play', ['ana', 'beto', ...SEATED.slice(1)]],
	])('stands the player %s by the table, in no seat the game gives another', (_, players) => {
		const { plazaRoom, enter, clock } = setup();
		const room = enter();
		const welcomed = welcome({ players, game: IMPOSTOR });
		const view = {
			...welcomed.view,
			players: welcomed.view.players.map((member) =>
				member.id === 'beto' && players[1] === 'beto'
					? { ...member, role: 'spectator' as const }
					: member,
			),
		};
		room.receive({ ...welcomed, view });
		plazaRoom.setFlat('games');
		clock.advance(WALK_INTERVAL_MS);
		// Ana sits in her seat, which a player with no seat must never take, nor yield to.
		room.walk('ana', flatSitWalk(impostor(0)));
		clock.advance(WALK_INTERVAL_MS);
		const { x, z } = standPlace('games');
		expect(room.sent).toEqual([{ pos: [x, z] }]);
	});
});

const BOTS = ['@bot:1', '@bot:2'] as const;

/** Where a plaza draws a member by the latest walk it was told, at `now` on the screen's clock. */
const drawnAt = ({ walk, since, when }: Moved, now: number): Place =>
	botPlace({ walk, began: 0, until: null }, since * 1000 + now - when);

const apart = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.z - b.z);

/** The same place, but for how a number rounds when worked out another way. */
const expectSamePlace = (a: Place | undefined, b: Place): void => {
	expect(a).toBeDefined();
	if (a) expect(apart(a, b)).toBeLessThan(1e-6);
};

/** Less than a step: what a clock estimated a little off puts between two screens. */
const WITHIN_A_STEP = 0.3;

/** The latest walk `plaza` was told for each bot, by its kind and seat, and where it starts. */
const sittingAt = (moved: Moved | undefined) =>
	moved?.walk.kind === 'sitting' ? { seat: moved.walk.seat, at: moved.walk.at } : undefined;

/**
 * Ana, who hosts, and Beto, each on their own screen and its plaza, in a room with two bots, the
 * first after Ana and the second after Beto. Beto's estimate of the server's clock is `skew` ms
 * ahead of Ana's, and their walks reach each other only on `deliver()`.
 */
function botsRoom(skew = 0) {
	const players = ['ana', '@bot:1', 'beto', '@bot:2'];
	const screen = (you: string, serverStart: number) => {
		const one = setup(serverStart);
		const room = one.enter();
		const plaza = fakePlaza(STANDING, one.clock.now);
		one.plazaRoom.attach(plaza.plaza);
		room.receive(welcome({ you, players }));
		return { ...one, room, plaza };
	};
	const ana = screen('ana', SERVER_TIME);
	const beto = screen('beto', SERVER_TIME + skew);
	const toBeto: RoomWalk[] = [];
	const toAna: RoomWalk[] = [];
	ana.room.relayTo((walk) => toBeto.push(walk));
	beto.room.relayTo((walk) => toAna.push(walk));
	const advance = (ms: number): void => {
		ana.clock.advance(ms);
		beto.clock.advance(ms);
	};
	/** The walks on their way get there, at once. */
	const flush = (): void => {
		for (const walk of toBeto.splice(0)) beto.room.walk('ana', walk);
		for (const walk of toAna.splice(0)) ana.room.walk('beto', walk);
	};
	return {
		ana,
		beto,
		advance,
		flush,
		/** Every walk on its way gets there, and the room's pace lets the ones it sets off out. */
		deliver() {
			for (let round = 0; round < 5; round++) {
				flush();
				advance(WALK_INTERVAL_MS);
			}
		},
	};
}

/** Where each bot is in `roster`: the table it sits at, or null in the plaza. */
const botTables = (roster: Roster) =>
	roster.filter(({ id }) => id.startsWith('@bot')).map(({ table }) => table);

describe('createPlazaRoom: the room’s bots', () => {
	it('strolls each bot the plaza, the same walks on two screens fed the same clock', () => {
		const { ana, beto, advance } = botsRoom();
		for (let second = 0; second < 180; second++) {
			advance(1_000);
			for (const id of BOTS) {
				const theirs = beto.plaza.latest.get(id);
				const hers = ana.plaza.latest.get(id);
				expect(theirs?.walk).toEqual(hers?.walk);
				expectSamePlace(drawnAt(theirs!, beto.clock.now()), drawnAt(hers!, ana.clock.now()));
			}
		}
		for (const id of BOTS) {
			const walks = ana.plaza.calls.flatMap((call) =>
				call[0] === 'move' && call[1] === id ? [call[2]] : [],
			);
			// About one walk a stretch, each from where the one before ended, to a place of its own.
			expect(walks.length).toBeGreaterThan(8);
			for (const [i, walk] of walks.entries()) {
				expect(walk.kind).toBe('walking');
				if (walk.kind !== 'walking') continue;
				if (i > 0) expect(walk.at).toEqual((walks[i - 1] as { to: Place }).to);
				expect(apart(walk.at, walk.to)).toBeGreaterThan(0);
			}
		}
		expect(new Set(BOTS.map((id) => JSON.stringify(ana.plaza.latest.get(id)?.walk))).size).toBe(2);
		expect(botTables(ana.plazaRoom.roster)).toEqual([null, null]);
		expect(botTables(beto.plazaRoom.roster)).toEqual([null, null]);
	});

	it('draws each bot within a step on two screens whose clocks are a little apart', () => {
		const { ana, beto, advance } = botsRoom(80);
		for (let tenth = 0; tenth < 1_200; tenth++) {
			advance(100);
			for (const id of BOTS) {
				const hers = drawnAt(ana.plaza.latest.get(id)!, ana.clock.now());
				const theirs = drawnAt(beto.plaza.latest.get(id)!, beto.clock.now());
				expect(apart(hers, theirs)).toBeLessThan(WITHIN_A_STEP);
			}
		}
	});

	it('places each bot, on a screen that comes later, where the screens there draw it', () => {
		const later = 37_500;
		const ana = setup();
		const anaRoom = ana.enter();
		const anaPlaza = fakePlaza(STANDING, ana.clock.now);
		ana.plazaRoom.attach(anaPlaza.plaza);
		anaRoom.receive(welcome({ you: 'ana', players: ['ana', '@bot:1', 'beto', '@bot:2'] }));
		ana.clock.advance(later);
		const beto = setup(SERVER_TIME + later);
		const betoRoom = beto.enter();
		const betoPlaza = fakePlaza(STANDING, beto.clock.now);
		beto.plazaRoom.attach(betoPlaza.plaza);
		betoRoom.receive(welcome({ you: 'beto', players: ['ana', '@bot:1', 'beto', '@bot:2'] }));
		for (const id of BOTS) {
			const hers = anaPlaza.latest.get(id)!;
			const theirs = betoPlaza.latest.get(id)!;
			expect(theirs.walk).toEqual(hers.walk);
			expectSamePlace(drawnAt(theirs, beto.clock.now()), drawnAt(hers, ana.clock.now()));
		}
	});

	it('seats the bots where the host sits in a game’s lobby, in the seats nobody holds', () => {
		const { ana, beto, advance, deliver } = botsRoom();
		advance(5_000);
		// Beto sits first, but he doesn't host: the bots go on strolling.
		beto.plaza.report(sitting(impostor(0)));
		deliver();
		for (const screen of [ana, beto]) {
			for (const id of BOTS) expect(screen.plaza.latest.get(id)?.walk.kind).toBe('walking');
		}
		const strolled = BOTS.map((id) => drawnAt(ana.plaza.latest.get(id)!, ana.clock.now()));
		ana.plaza.report(sitting(impostor(1)));
		deliver();
		for (const screen of [ana, beto]) {
			// Each walks to its seat from where it strolled, in the room's order.
			for (const [i, id] of BOTS.entries()) {
				const moved = screen.plaza.latest.get(id);
				expect(sittingAt(moved)?.seat).toEqual(impostor(i + 2));
				expectSamePlace(sittingAt(moved)?.at, strolled[i]!);
				expect(moved?.since).toBe(0);
			}
			expect(botTables(screen.plazaRoom.roster)).toEqual(['games', 'games']);
		}
	});

	it('gets the bots up once the host stands, and strolls them from their seats', () => {
		const { ana, beto, advance, deliver } = botsRoom();
		ana.plaza.report(sitting(impostor(0)));
		deliver();
		advance(30_000);
		ana.plaza.report({ kind: 'walking', at: { x: 0, z: 0 }, to: { x: 4, z: 4 } });
		const time = ana.serverNow();
		deliver();
		for (const screen of [ana, beto]) {
			for (const [i, id] of BOTS.entries()) {
				const { walk, since } = screen.plaza.latest.get(id)!;
				const seat = seatPlaces('games')[i + 1];
				expect(walk).toEqual({ kind: 'walking', at: seat, to: strollAt(id, time).walk.to });
				expect(since).toBe(0);
			}
			expect(botTables(screen.plazaRoom.roster)).toEqual([null, null]);
		}
		// Once they've got there, they follow their stroll again.
		advance(60_000);
		for (const id of BOTS) {
			expect(ana.plaza.latest.get(id)?.walk).toEqual(strollAt(id, ana.serverNow()).walk);
		}
	});

	it('never makes a bot jump on either screen as the host gets up just before its stroll moves on', () => {
		const { ana, beto, advance, flush, deliver } = botsRoom();
		ana.plaza.report(sitting(impostor(0)));
		deliver();
		// Ana gets up 10 ms before the first bot's stroll sets off its next walk.
		const next = strollAt('@bot:1', ana.serverNow() + 20_000).next;
		advance(next - 10 - ana.serverNow());
		ana.plaza.report({ kind: 'walking', at: { x: 0, z: 0 }, to: { x: 4, z: 4 } });
		flush();
		const drawn = () =>
			[ana, beto].map((screen) =>
				BOTS.map((id) => drawnAt(screen.plaza.latest.get(id)!, screen.clock.now())),
			);
		let [hers, theirs] = drawn();
		for (let tenth = 0; tenth < 600; tenth++) {
			advance(100);
			const [herNow, theirNow] = drawn();
			for (const [i] of BOTS.entries()) {
				// No faster than twice a member's pace: a jump would be metres.
				expect(apart(herNow![i]!, hers![i]!)).toBeLessThan(0.52);
				expectSamePlace(theirNow![i], herNow![i]!);
			}
			[hers, theirs] = [herNow, theirNow];
		}
		expect(theirs).toBeDefined();
	});

	it('strolls the bots while the host sits at a table this app doesn’t have, as an older app’s', () => {
		const { beto, deliver } = botsRoom();
		// The host's walk as an app from before every game was played at one table sends it.
		beto.room.walk('ana', { pos: [1, 1], sit: { table: 'impostor', seat: 0 } });
		deliver();
		for (const id of BOTS) expect(beto.plaza.latest.get(id)?.walk.kind).toBe('walking');
		expect(beto.plaza.latest.get('ana')?.walk).toEqual({ kind: 'standing', at: { x: 1, z: 1 } });
		expect(botTables(beto.plazaRoom.roster)).toEqual([null, null]);
	});

	it('gives a person the seat a bot sits in, and moves the bot on to the next one nobody holds', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		const plaza = fakePlaza(sitting(impostor(0)));
		plazaRoom.attach(plaza.plaza);
		room.receive(welcome({ you: 'ana', players: ['ana', 'beto', '@bot:1', '@bot:2'] }));
		plaza.take();
		room.walk('beto', { pos: [1, 1], sit: { table: 'games', seat: 1 } });
		const moves = plaza
			.take()
			.filter((call): call is Move => call[0] === 'move' && call[1].startsWith('@bot'));
		const [, second, third] = seatPlaces('games');
		expect(moves.map(([, id, walk, since]) => [id, walk, since])).toEqual([
			['@bot:1', { kind: 'sitting', at: second, seat: impostor(2) }, 0],
			['@bot:2', { kind: 'sitting', at: third, seat: impostor(3) }, 0],
		]);
		expect(plaza.calls.some(([kind]) => kind === 'changeSeat')).toBe(false);
	});

	it('walks the bots to the seats a game gives them as it starts, from where they stroll', () => {
		const { plazaRoom, enter, clock } = setup();
		const plaza = fakePlaza(STANDING, clock.now);
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', '@bot:1', 'beto', '@bot:2'] }));
		clock.advance(7_000);
		const strolled = BOTS.map((id) => drawnAt(plaza.latest.get(id)!, clock.now()));
		plaza.take();
		room.game(IMPOSTOR);
		const moves = plaza.take().filter((call): call is Move => call[0] === 'move');
		expect(moves.map(([, id, , since]) => [id, since])).toEqual([
			['@bot:1', 0],
			['@bot:2', 0],
		]);
		for (const [i, id] of BOTS.entries()) {
			const moved = plaza.latest.get(id);
			expect(sittingAt(moved)?.seat).toEqual(impostor(i === 0 ? 1 : 3));
			expectSamePlace(sittingAt(moved)?.at, strolled[i]!);
		}
		expect(botTables(plazaRoom.roster)).toEqual(['games', 'games']);
	});

	it('places a bot found in a running game in its seat, and gets it up as the game ends', () => {
		const { plazaRoom, enter, serverNow } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', '@bot:1', 'beto'], game: IMPOSTOR }));
		const seat = seatPlaces('games')[1];
		const found = plaza.take().find((call): call is Move => call[0] === 'move');
		expect(found?.[2]).toEqual({ kind: 'sitting', at: seat, seat: impostor(1) });
		// Drawn there already, or walked there from close by: it sat down long ago.
		expect(found?.[3]).toBeGreaterThan(3600);
		// Ana hosts, and isn't at the table.
		room.game(null);
		expect(plaza.take().filter(([kind]) => kind === 'move')).toEqual([
			[
				'move',
				'@bot:1',
				{ kind: 'walking', at: seat, to: strollAt('@bot:1', serverNow()).walk.to },
				0,
			],
		]);
		expect(botTables(plazaRoom.roster)).toEqual([null]);
	});

	it('keeps the bots in their seats as a game ends while the host sits at its table', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza(sitting(impostor(0)));
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ you: 'ana', players: ['ana', '@bot:1', '@bot:2'], game: IMPOSTOR }));
		plaza.take();
		room.game(null);
		expect(plaza.take().filter(([kind]) => kind === 'move')).toEqual([]);
		expect(botTables(plazaRoom.roster)).toEqual(['games', 'games']);
	});

	it('moves a bot to its new seat as the seats change, from the one it had', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', '@bot:1', 'beto'], game: IMPOSTOR }));
		plaza.take();
		room.members(['@bot:1', 'beto']);
		expect(plaza.take().filter(([kind]) => kind === 'move')).toEqual([
			['move', '@bot:1', { kind: 'sitting', at: seatPlaces('games')[1], seat: impostor(0) }, 0],
		]);
	});

	it('walks the bots no more once the stay is over', () => {
		const { plazaRoom, enter, clock } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', '@bot:1', 'beto', '@bot:2'] }));
		room.end();
		plaza.take();
		clock.advance(120_000);
		expect(plaza.take()).toEqual([]);
	});

	it('tells the plaza that each bot, and nobody else, gives its seat up to the player', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', '@bot:1', 'beto', 'cata'] }));
		expect(Object.fromEntries(plaza.givesUp)).toEqual({ ana: false, '@bot:1': true, cata: false });
	});

	it('says whether a plaza is attached, the room drawn in it, until it lets it go', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		room.receive(welcome({ players: ['ana', 'beto'] }));
		expect(plazaRoom.attached).toBe(false);
		const plaza = fakePlaza();
		const letGo = plazaRoom.attach(plaza.plaza);
		// Attached, the room's members are in it already.
		expect(plazaRoom.attached).toBe(true);
		expect(plaza.calls).toContainEqual(['set', 'ana', expect.any(String), false]);
		letGo();
		expect(plazaRoom.attached).toBe(false);
	});

	it('tells the plaza that its walkers stay as they are for each bot, and for nobody else', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', '@bot:1', 'beto', 'cata'] }));
		expect(Object.fromEntries(plaza.spares)).toEqual({ ana: false, '@bot:1': true, cata: false });
	});

	it('tells the plaza that each bot, and nobody else, strolls on its own, off the tables’ seats', () => {
		const { plazaRoom, enter } = setup();
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		const room = enter();
		room.receive(welcome({ players: ['ana', '@bot:1', 'beto', 'cata'] }));
		expect(Object.fromEntries(plaza.strolls)).toEqual({ ana: false, '@bot:1': true, cata: false });
	});

	it('sits a person at a lobby table full of people and bots in a bot’s seat, and moves the bot on', () => {
		const { plazaRoom, enter, clock } = setup();
		const seats = seatPlaces('games').length;
		// People in every seat but the last three.
		const people = ['ana', ...Array.from({ length: seats - 4 }, (_, i) => `person-${i}`)];
		const walks = Object.fromEntries(
			people.map((id, seat) => [id, timed(flatSitWalk(impostor(seat)), 0)]),
		);
		const room = enter();
		// A 3D plaza hidden behind the 2D one, which draws the room all the same.
		const plaza = fakePlaza();
		plazaRoom.attach(plaza.plaza);
		plazaRoom.setFlat(null);
		room.receive(welcome({ players: [...people, 'beto', '@bot:1', '@bot:2', '@bot:3'], walks }));
		// Ana hosts and sits: the bots take the three seats left.
		expect(sittingAt(plaza.latest.get('@bot:3'))?.seat).toEqual(impostor(seats - 1));
		plazaRoom.setFlat('games');
		clock.advance(WALK_INTERVAL_MS);
		// Beto takes the worst framed seat, the last bot's, which stands by the table instead.
		expect(room.sent.at(-1)).toEqual(flatSitWalk(impostor(seats - 1)));
		expect(sittingAt(plaza.latest.get('@bot:3'))?.seat).toEqual(impostor(seats));
		expect(sittingAt(plaza.latest.get('@bot:2'))?.seat).toEqual(impostor(seats - 2));
		expect(plazaRoom.roster.find(({ you }) => you)?.table).toBe('games');
	});

	it('lists each bot in the plaza while it strolls and at the table while it sits, with no 3D', () => {
		const { plazaRoom, enter } = setup();
		const room = enter();
		room.receive(welcome({ you: 'ana', players: ['ana', '@bot:1', 'beto', '@bot:2'] }));
		plazaRoom.setFlat(null);
		expect(botTables(plazaRoom.roster)).toEqual([null, null]);
		plazaRoom.setFlat('games');
		expect(botTables(plazaRoom.roster)).toEqual(['games', 'games']);
		plazaRoom.setFlat(null);
		expect(botTables(plazaRoom.roster)).toEqual([null, null]);
	});
});
