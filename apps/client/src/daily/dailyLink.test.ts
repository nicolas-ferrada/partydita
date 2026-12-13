// The Daily Trivia the page was opened for, from the day's public page's "Play", read from the
// address, or in the Discord server's channel its Daily Trivia arrives in, as the first status says
// where today's play isn't finished: opened once the player may play, a new guest only after
// "Accept and play", once per page, never where a room's link came too nor over a game running in
// the player's room, whichever of the room and the status comes first; and `?daily=1` dropped from
// the address as it's used, so that a reload doesn't open it again.
import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type {
	ActivityChannel,
	DailyStatus,
	GameState,
	RoomPlayer,
	RoomRef,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createStore, type Store } from '../gameHost/store';
import { createMenu } from '../menu';
import type { AddressPage } from '../roomAddress';
import type { RoomsState } from '../rooms';
import { followRoomGames } from './dailyInRoom';
import { dailyInAddress, dropDailyFromAddress, openDailyFromLink, opensHere } from './dailyLink';
import { createDailyStatus, statusAfter, type DailyCard } from './dailyStatus';
import { fail, fakeServer, HALFWAY, ok, RESULT, TODAY, type Answer } from './fixtures';

/** A page at `address`, which records each address the history is told to show. */
function fakePage(address: string, refuse = false) {
	const url = new URL(address, 'https://partydita.com');
	const shown: string[] = [];
	const page: AddressPage = {
		location: {
			get pathname() {
				return url.pathname;
			},
			get search() {
				return url.search;
			},
			get hash() {
				return url.hash;
			},
		},
		history: {
			state: { kept: true },
			replaceState(state: unknown, _unused: string, next?: string | URL | null) {
				if (refuse) throw new DOMException('Too many calls', 'SecurityError');
				expect(state).toEqual({ kept: true });
				const target = new URL(String(next), url);
				url.pathname = target.pathname;
				url.search = target.search;
				url.hash = target.hash;
				shown.push(`${url.pathname}${url.search}${url.hash}`);
			},
		},
	};
	return { page, shown };
}

/** Whether the player may play, which the test turns. */
function readiness(initial: boolean) {
	let ready = initial;
	const runs = new Set<(ready: boolean) => void>();
	return {
		subscribe(run: (ready: boolean) => void) {
			runs.add(run);
			run(ready);
			return () => void runs.delete(run);
		},
		set(next: boolean) {
			ready = next;
			for (const run of [...runs]) run(ready);
		},
	};
}

/** Today's status where nothing asked for it: the web's day's page alone decides. */
const unknown = () => createStore<DailyCard>({ kind: 'unknown' });

const CHANNEL: ActivityChannel = {
	guildId: '1100000000000000001',
	channelId: '1200000000000000002',
};

/** Today's status from the server's Daily Trivia channel. */
const here = (status: DailyStatus): DailyStatus => ({ ...status, here: true });

const settled = () => new Promise((done) => setTimeout(done, 0));

const ROOM: RoomRef = { roomId: 'd7'.repeat(32), code: 'KMRT' };
const QUIZ: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };

const person = (id: string): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/**
 * Luna's room with Sol, `game` running in it; Luna in its audience where `audience`; a public room
 * where `open`.
 */
function roomWith({
	game = null,
	audience = false,
	open = false,
}: { game?: GameState | null; audience?: boolean; open?: boolean } = {}): RoomSnapshot {
	const players = audience ? [person('sol')] : [person('luna'), person('sol')];
	return {
		you: 'luna',
		seq: 1,
		view: {
			id: ROOM.roomId,
			code: ROOM.code,
			seq: 1,
			step: 0,
			hostId: players[0]?.id ?? null,
			contentLocale: 'en',
			...(open ? { public: true } : {}),
			players,
			selectedGame: null,
			game,
			lastResult: null,
			session: { played: 0, since: null, awardsFrom: 5 },
			audience: {
				top: [],
				last: null,
				invite: null,
				first: false,
				count: audience ? 1 : 0,
				hands: [],
				seats: 0,
				hostPicks: false,
			},
			bots: { max: 3, seats: 0, humansOnly: [] },
		},
		private: null,
		online: [...players.map(({ id }) => id), ...(audience ? ['luna'] : [])],
		...(audience ? { audience: { points: 0 } } : {}),
	};
}

/** The player's rooms, in none yet, as before they may play. */
const noRoom = () => createStore<RoomsState>({ kind: 'waiting' });

/** The player gets into `room`: a stay the test moves from one state to the next. */
function enter(rooms: Store<RoomsState>, room: RoomSnapshot): Store<RoomConnectionState> {
	const stay = createStore<RoomConnectionState>({ phase: 'in', room });
	rooms.set({
		kind: 'room',
		room: ROOM,
		way: 'code',
		connection: stay as unknown as RoomConnection,
	});
	return stay;
}

/**
 * The Activity's page in a server's channel, opened with no link, its status asked of a server that
 * answers each ask as `answer` says, the player not yet allowed to play nor in a room, and the room's
 * games followed too, as the app wires them.
 */
function inChannel(answer: () => Answer | 'pending', { room = false } = {}) {
	const { page, shown } = fakePage('/?frame_id=frame&instance_id=instance&platform=desktop');
	const ready = readiness(false);
	const server = fakeServer(answer);
	const status = createDailyStatus({ session: server, ready, lang: () => 'en', channel: CHANNEL });
	const screen = createMenu();
	const rooms = noRoom();
	followRoomGames({ rooms, status, screen });
	const opened = openDailyFromLink({ room, rooms, ready, status, screen, page });
	return { ready, server, status, screen, shown, rooms, opened };
}

describe('dailyInAddress', () => {
	it('reads the day’s page’s "Play", with or without its "?"', () => {
		expect(dailyInAddress('?daily=1')).toBe(true);
		expect(dailyInAddress('daily=1&lang=es')).toBe(true);
		expect(dailyInAddress('?room=KMRT&daily=1')).toBe(true);
	});

	it('reads nothing else as it', () => {
		expect(dailyInAddress('')).toBe(false);
		expect(dailyInAddress('?daily=0')).toBe(false);
		expect(dailyInAddress('?daily=')).toBe(false);
		expect(dailyInAddress('?room=KMRT')).toBe(false);
	});
});

describe('dropDailyFromAddress', () => {
	it('takes it out in place, keeping the rest of the address', () => {
		const { page, shown } = fakePage('/?lang=es&daily=1#top');
		dropDailyFromAddress(page);
		expect(shown).toEqual(['/?lang=es#top']);
		const alone = fakePage('/?daily=1');
		dropDailyFromAddress(alone.page);
		expect(alone.shown).toEqual(['/']);
	});

	it('leaves an address without it alone', () => {
		const { page, shown } = fakePage('/?room=KMRT');
		dropDailyFromAddress(page);
		expect(shown).toEqual([]);
	});

	it('goes on where the browser refuses it', () => {
		const { page } = fakePage('/?daily=1', true);
		expect(() => dropDailyFromAddress(page)).not.toThrow();
	});
});

describe('openDailyFromLink', () => {
	it('opens the Daily Trivia once the player may play, and drops it from the address then', () => {
		const { page, shown } = fakePage('/?daily=1');
		const ready = readiness(false);
		const screen = createMenu();
		openDailyFromLink({ room: false, rooms: noRoom(), ready, status: unknown(), screen, page });
		// A new guest, before "Accept and play".
		expect(screen.open).toBe(false);
		expect(shown).toEqual([]);
		ready.set(true);
		expect(screen.open).toBe(true);
		expect(shown).toEqual(['/']);
	});

	it('opens it at once for a player who may already play', () => {
		const { page } = fakePage('/?daily=1');
		const screen = createMenu();
		openDailyFromLink({
			room: false,
			rooms: noRoom(),
			ready: readiness(true),
			status: unknown(),
			screen,
			page,
		});
		expect(screen.open).toBe(true);
	});

	it('opens it only once', () => {
		const { page } = fakePage('/?daily=1');
		const ready = readiness(true);
		const screen = createMenu();
		openDailyFromLink({ room: false, rooms: noRoom(), ready, status: unknown(), screen, page });
		screen.setOpen(false);
		ready.set(false);
		ready.set(true);
		expect(screen.open).toBe(false);
	});

	it('says whether it opened the screen, which stays said once it closes', () => {
		const { page } = fakePage('/?daily=1');
		const ready = readiness(false);
		const screen = createMenu();
		const opened = openDailyFromLink({
			room: false,
			rooms: noRoom(),
			ready,
			status: unknown(),
			screen,
			page,
		});
		expect(opened()).toBe(false);
		ready.set(true);
		expect(opened()).toBe(true);
		screen.setOpen(false);
		expect(opened()).toBe(true);
	});

	it('says it opened nothing where the player opened the screen, or a room’s link came', () => {
		const ready = readiness(true);
		const screen = createMenu();
		const plain = openDailyFromLink({
			room: false,
			rooms: noRoom(),
			ready,
			status: unknown(),
			screen,
			page: fakePage('/').page,
		});
		screen.setOpen(true);
		expect(plain()).toBe(false);
		const linked = openDailyFromLink({
			room: true,
			rooms: noRoom(),
			ready,
			status: unknown(),
			screen: createMenu(),
			page: fakePage('/?room=KMRT&daily=1').page,
		});
		expect(linked()).toBe(false);
	});

	it('never opens it where a room’s link came too, which wins, and drops it at once', () => {
		const { page, shown } = fakePage('/?room=KMRT&daily=1');
		const ready = readiness(false);
		const screen = createMenu();
		openDailyFromLink({ room: true, rooms: noRoom(), ready, status: unknown(), screen, page });
		expect(shown).toEqual(['/?room=KMRT']);
		ready.set(true);
		expect(screen.open).toBe(false);
	});

	it('opens nothing on a page opened without it, as after a reload', () => {
		const { page, shown } = fakePage('/');
		const ready = readiness(false);
		const screen = createMenu();
		openDailyFromLink({ room: false, rooms: noRoom(), ready, status: unknown(), screen, page });
		ready.set(true);
		expect(screen.open).toBe(false);
		expect(shown).toEqual([]);
	});

	it('opens nothing over a game running in the player’s room, nor as it ends, and drops it', () => {
		const { page, shown } = fakePage('/?daily=1');
		const ready = readiness(false);
		const rooms = noRoom();
		const screen = createMenu();
		openDailyFromLink({ room: false, rooms, ready, status: unknown(), screen, page });
		const stay = enter(rooms, roomWith({ game: QUIZ }));
		ready.set(true);
		expect(screen.open).toBe(false);
		expect(shown).toEqual(['/']);
		stay.set({ phase: 'in', room: roomWith() });
		ready.set(false);
		ready.set(true);
		expect(screen.open).toBe(false);
	});

	it('opens it in the player’s room where no game runs', () => {
		const { page } = fakePage('/?daily=1');
		const ready = readiness(false);
		const rooms = noRoom();
		const screen = createMenu();
		openDailyFromLink({ room: false, rooms, ready, status: unknown(), screen, page });
		enter(rooms, roomWith());
		ready.set(true);
		expect(screen.open).toBe(true);
	});
});

describe('opensHere', () => {
	it('opens it where the status comes from the server’s Daily Trivia channel, today’s play not finished', () => {
		expect(opensHere({ kind: 'today', status: here(TODAY) })).toBe(true);
		expect(opensHere({ kind: 'today', status: here(HALFWAY) })).toBe(true);
	});

	it('opens nothing once today’s play is finished, there or anywhere else', () => {
		expect(opensHere({ kind: 'today', status: here(statusAfter(RESULT)) })).toBe(false);
		expect(opensHere({ kind: 'today', status: TODAY })).toBe(false);
		expect(opensHere({ kind: 'today', status: HALFWAY })).toBe(false);
		expect(opensHere({ kind: 'off' })).toBe(false);
		expect(opensHere({ kind: 'unknown' })).toBe(false);
	});
});

describe('openDailyFromLink in the server’s Daily Trivia channel', () => {
	it('opens the Daily Trivia as the first status says so, only once the player may play', async () => {
		const { ready, server, screen, shown, opened } = inChannel(() => ok(here(TODAY)));
		await settled();
		// Signing in, or on "Before you play": nothing asked, nothing open.
		expect(server.sent).toEqual([]);
		expect(screen.open).toBe(false);
		expect(opened()).toBe(false);
		ready.set(true);
		await settled();
		expect(server.sent.map(({ path }) => path)).toEqual([
			'/api/daily?lang=en&guild=1100000000000000001&channel=1200000000000000002',
		]);
		expect(screen.open).toBe(true);
		expect(opened()).toBe(true);
		// Nothing of the address was the Daily Trivia's.
		expect(shown).toEqual([]);
	});

	it('opens it for a play left halfway', async () => {
		const { ready, screen } = inChannel(() => ok(here(HALFWAY)));
		ready.set(true);
		await settled();
		expect(screen.open).toBe(true);
	});

	it('leaves the player in the plaza once today’s play is finished', async () => {
		const { ready, screen } = inChannel(() => ok(here(statusAfter(RESULT))));
		ready.set(true);
		await settled();
		expect(screen.open).toBe(false);
	});

	it('leaves the player in the plaza in any other channel, and where the server has none today', async () => {
		for (const answer of [ok(TODAY), fail(404, 'no_daily')]) {
			const { ready, screen } = inChannel(() => answer);
			ready.set(true);
			await settled();
			expect(screen.open).toBe(false);
		}
	});

	it('opens it only once: a later status doesn’t open it again once the player left it', async () => {
		let answer = ok(here(TODAY));
		const { ready, status, screen } = inChannel(() => answer);
		ready.set(true);
		await settled();
		expect(screen.open).toBe(true);
		// The player leaves it halfway, and the screen's close asks for today's status again.
		screen.setOpen(false);
		answer = ok(here(HALFWAY));
		await status.ask();
		expect(status.state).toEqual({ kind: 'today', status: here(HALFWAY) });
		expect(screen.open).toBe(false);
		// Signed out and in again, or the terms asked again.
		ready.set(false);
		ready.set(true);
		await settled();
		expect(screen.open).toBe(false);
	});

	it('lets only the first status decide: a later one from the channel opens nothing', async () => {
		let answer = ok(TODAY);
		const { ready, status, screen } = inChannel(() => answer);
		ready.set(true);
		await settled();
		expect(screen.open).toBe(false);
		answer = ok(here(TODAY));
		await status.ask();
		expect(screen.open).toBe(false);
	});

	it('leaves it to the next sign-in where the player went before the first status came', async () => {
		let answer: Answer | 'pending' = 'pending';
		const { ready, server, screen } = inChannel(() => answer);
		ready.set(true);
		ready.set(false);
		server.pending[0]?.settle(ok(here(TODAY)));
		await settled();
		expect(screen.open).toBe(false);
		answer = ok(here(TODAY));
		ready.set(true);
		await settled();
		expect(screen.open).toBe(true);
	});

	it('never opens it where a room’s link came too, which wins', async () => {
		const { ready, screen } = inChannel(() => ok(here(TODAY)), { room: true });
		ready.set(true);
		await settled();
		expect(screen.open).toBe(false);
	});

	it('opens it once where the day’s page’s "Play" asked for it too', async () => {
		const { page, shown } = fakePage('/?daily=1');
		const ready = readiness(false);
		const status = createDailyStatus({
			session: fakeServer(() => ok(here(TODAY))),
			ready,
			lang: () => 'en',
			channel: CHANNEL,
		});
		const screen = createMenu();
		let opens = 0;
		screen.subscribe((open) => {
			if (open) opens += 1;
		});
		openDailyFromLink({ room: false, rooms: noRoom(), ready, status, screen, page });
		ready.set(true);
		await settled();
		expect(opens).toBe(1);
		expect(shown).toEqual(['/']);
	});
});

describe('openDailyFromLink in the server’s Daily Trivia channel, with the player’s room', () => {
	it('opens nothing over a game running in the room as the first status comes', async () => {
		const { ready, rooms, screen } = inChannel(() => ok(here(TODAY)));
		ready.set(true);
		// The room's snapshot comes back before today's status.
		enter(rooms, roomWith({ game: QUIZ }));
		await settled();
		expect(screen.open).toBe(false);
	});

	it('closes it as the room comes after the first status with a game running there', async () => {
		const { ready, rooms, screen } = inChannel(() => ok(here(TODAY)));
		ready.set(true);
		await settled();
		expect(screen.open).toBe(true);
		enter(rooms, roomWith({ game: QUIZ }));
		expect(screen.open).toBe(false);
	});

	it('opens nothing over a game in the room’s audience, in a public room, or while the room reconnects', async () => {
		const stays: RoomConnectionState[] = [
			{ phase: 'in', room: roomWith({ game: QUIZ, audience: true }) },
			{ phase: 'in', room: roomWith({ game: QUIZ, open: true }) },
			{ phase: 'reconnecting', room: roomWith({ game: QUIZ }) },
		];
		for (const state of stays) {
			const { ready, rooms, screen } = inChannel(() => ok(here(TODAY)));
			ready.set(true);
			enter(rooms, roomWith()).set(state);
			await settled();
			expect(screen.open).toBe(false);
		}
	});

	it('opens it as before where no game runs: in the room, its audience, a public room or no room', async () => {
		for (const room of [roomWith(), roomWith({ audience: true }), roomWith({ open: true }), null]) {
			const { ready, rooms, screen } = inChannel(() => ok(here(TODAY)));
			ready.set(true);
			// On the web before any room, home is on its way.
			if (room === null) rooms.set({ kind: 'finding', way: 'mine' });
			else enter(rooms, room);
			await settled();
			expect(screen.open).toBe(true);
		}
	});

	it('opens nothing as the game ends right after the first status came: the first one decided', async () => {
		const { ready, rooms, server, status, screen } = inChannel(() => ok(here(TODAY)));
		ready.set(true);
		const stay = enter(rooms, roomWith({ game: QUIZ }));
		await settled();
		stay.set({ phase: 'in', room: roomWith() });
		await settled();
		// The game's end asked for today's status again, for the card in the lobby.
		expect(server.sent).toHaveLength(2);
		expect(status.state).toEqual({ kind: 'today', status: here(TODAY) });
		expect(screen.open).toBe(false);
	});

	it('opens it where the stay with a game ended before the first status came', async () => {
		const { ready, rooms, screen } = inChannel(() => ok(here(TODAY)));
		ready.set(true);
		const stay = enter(rooms, roomWith({ game: QUIZ }));
		stay.set({ phase: 'out', exit: { why: 'left' } });
		await settled();
		expect(screen.open).toBe(true);
	});
});
