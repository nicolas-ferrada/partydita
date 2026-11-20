// The card after a game, on its clock, over a sequence of the room's messages faked: each piece of
// news shows and starts its clock again, 7 s with the player's level up or an achievement and 5 s
// otherwise; a press closes it, and so does a game starting and the stay changing; the player's own
// level up adds nothing; several others' share the card; news that raised the player's level
// renews their session once, while any other news doesn't; and what the player's games gave them
// goes to the account's shop, each once.
import type { RoomConnection, RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type {
	ProgressMessage,
	RoomEvent,
	RoomPlayer,
	RoomRef,
	RoomView,
	ServerMessage,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { followAfterGame } from './afterGame';
import type { AfterGameNews } from './afterGameNews';
import type { RoomsState } from '../rooms';

const LUNA = 'p-luna';
const BETO = 'p-beto';
const CARO = 'p-caro';
const ANA = 'p-ana';
const REF: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

const member = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 3,
});

const VIEW: RoomView = {
	id: REF.roomId,
	code: REF.code,
	seq: 4,
	step: 4,
	hostId: LUNA,
	players: [member(ANA, 'Ana'), member(LUNA, 'Luna'), member(BETO, 'Beto'), member(CARO, 'Caro')],
	contentLocale: 'en',
	selectedGame: null,
	game: null,
	lastResult: null,
	session: { played: 1, since: null, awardsFrom: 5 },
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

const ROOM: RoomSnapshot = { you: LUNA, seq: 4, view: VIEW, private: null, online: [LUNA] };

const XP: ProgressMessage = {
	t: 'progress',
	game: 'quiz',
	xp: 12,
	levelFrom: 7,
	level: 7,
	into: 27,
	needed: 120,
	unlocked: [],
};
const LEVEL_UP: ProgressMessage = { ...XP, levelFrom: 4, level: 5, into: 6, needed: 90 };
const ACHIEVEMENT: ProgressMessage = { ...XP, xp: 37, into: 52, unlocked: ['detective'] };

const fx = (...events: RoomEvent[]): ServerMessage => ({ t: 'fx', cid: null, by: null, events });
const levelUp = (id: string, level: number): ServerMessage =>
	fx({ type: 'level_up', data: { id, level } });
const STARTED = fx({ type: 'game_started', data: { gameId: 'quiz', players: [LUNA, BETO] } });

/** Timers that run only when the test moves the time on, each at the time it's due. */
function fakeClock() {
	let now = 0;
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
	return {
		timers,
		pending: () => due.size,
		advance(ms: number) {
			const until = now + ms;
			for (;;) {
				const found = [...due]
					.filter(([, timer]) => timer.at <= until)
					.sort(([, a], [, b]) => a.at - b.at)[0];
				if (!found) break;
				due.delete(found[0]);
				now = found[1].at;
				found[1].run();
			}
			now = until;
		},
	};
}

/** A stay in the room, which the test makes say messages, as its connection hands them on. */
function stay(room: RoomSnapshot = ROOM) {
	const state: RoomConnectionState = { phase: 'in', room };
	const listeners = new Set<(message: ServerMessage) => void>();
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			run(state);
			return () => {};
		},
		state,
		onMessage(listener: (message: ServerMessage) => void) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	} as unknown as RoomConnection;
	return {
		connection,
		listening: () => listeners.size,
		say(message: ServerMessage) {
			for (const listener of [...listeners]) listener(message);
		},
	};
}

function setup() {
	const clock = fakeClock();
	let roomsState: RoomsState = { kind: 'finding', way: 'mine' };
	const roomsRuns = new Set<(state: RoomsState) => void>();
	const rooms = {
		subscribe(run: (state: RoomsState) => void) {
			roomsRuns.add(run);
			run(roomsState);
			return () => {
				roomsRuns.delete(run);
			};
		},
	};
	let renewals = 0;
	const session = {
		renew() {
			renewals += 1;
			return Promise.resolve(true);
		},
	};
	const earned: Pick<ProgressMessage, 'coins'>[] = [];
	const shop = { earned: (progress: Pick<ProgressMessage, 'coins'>) => void earned.push(progress) };
	const afterGame = followAfterGame({ rooms, session, shop, timers: clock.timers });
	const told: (AfterGameNews | null)[] = [];
	afterGame.subscribe((news) => told.push(news));
	const enter = (room = stay()) => {
		roomsState = { kind: 'room', room: REF, way: 'code', connection: room.connection };
		for (const run of [...roomsRuns]) run(roomsState);
		return room;
	};
	const leave = () => {
		roomsState = { kind: 'finding', way: 'mine' };
		for (const run of [...roomsRuns]) run(roomsState);
	};
	return { clock, afterGame, told, enter, leave, renewals: () => renewals, earned };
}

describe('the card after a game', () => {
	it('shows what the game gave the player, as the server sent it', () => {
		const { afterGame, enter } = setup();
		enter().say(XP);
		expect(afterGame.state).toEqual({ mine: XP, others: [] });
	});

	it('stays 5 s after XP alone, and closes then', () => {
		const { afterGame, clock, enter } = setup();
		enter().say(XP);
		clock.advance(4_999);
		expect(afterGame.state).not.toBeNull();
		clock.advance(1);
		expect(afterGame.state).toBeNull();
		expect(clock.pending()).toBe(0);
	});

	it('stays 7 s after a level up, and after an achievement', () => {
		for (const progress of [LEVEL_UP, ACHIEVEMENT]) {
			const { afterGame, clock, enter } = setup();
			enter().say(progress);
			clock.advance(6_999);
			expect(afterGame.state?.mine).toEqual(progress);
			clock.advance(1);
			expect(afterGame.state).toBeNull();
		}
	});

	it('stays 5 s after another’s level up alone', () => {
		const { afterGame, clock, enter } = setup();
		enter().say(levelUp(BETO, 8));
		expect(afterGame.state).toEqual({
			mine: null,
			others: [{ id: BETO, name: 'Beto', level: 8 }],
		});
		clock.advance(4_999);
		expect(afterGame.state).not.toBeNull();
		clock.advance(1);
		expect(afterGame.state).toBeNull();
	});

	it('starts its clock again with each piece of news, by all it shows', () => {
		const { afterGame, clock, enter } = setup();
		const room = enter();
		room.say(XP);
		clock.advance(4_000);
		room.say(levelUp(BETO, 8));
		clock.advance(4_999);
		expect(afterGame.state).toEqual({ mine: XP, others: [{ id: BETO, name: 'Beto', level: 8 }] });
		clock.advance(1);
		expect(afterGame.state).toBeNull();

		room.say(LEVEL_UP);
		clock.advance(6_000);
		room.say(levelUp(CARO, 4));
		// The player's level up is still on the card: 7 s again from the latest.
		clock.advance(6_999);
		expect(afterGame.state?.others).toEqual([{ id: CARO, name: 'Caro', level: 4 }]);
		clock.advance(1);
		expect(afterGame.state).toBeNull();
	});

	it('shows several others’ level ups together, in the order the room told them', () => {
		const { afterGame, enter } = setup();
		const room = enter();
		room.say(levelUp(ANA, 6));
		room.say(
			fx(
				{ type: 'level_up', data: { id: BETO, level: 8 } },
				{ type: 'level_up', data: { id: CARO, level: 4 } },
			),
		);
		expect(afterGame.state?.others.map(({ name }) => name)).toEqual(['Ana', 'Beto', 'Caro']);
	});

	it('adds nothing for the player’s own level up, nor for one no longer in the room', () => {
		const { afterGame, clock, enter, told } = setup();
		const room = enter();
		room.say(levelUp(LUNA, 5));
		room.say(levelUp('p-gone', 2));
		expect(afterGame.state).toBeNull();
		expect(told).toEqual([null]);
		expect(clock.pending()).toBe(0);
	});

	it('closes on a press, which stops its clock', () => {
		const { afterGame, clock, enter } = setup();
		enter().say(LEVEL_UP);
		afterGame.close();
		expect(afterGame.state).toBeNull();
		expect(clock.pending()).toBe(0);
	});

	it('closes as a game starts', () => {
		const { afterGame, clock, enter } = setup();
		const room = enter();
		room.say(LEVEL_UP);
		room.say(levelUp(BETO, 8));
		clock.advance(1_000);
		room.say(STARTED);
		expect(afterGame.state).toBeNull();
		expect(clock.pending()).toBe(0);
	});

	it('goes with the stay it came in, and hears only the stay the player is in', () => {
		const { afterGame, enter, leave } = setup();
		const first = enter();
		first.say(XP);
		leave();
		expect(afterGame.state).toBeNull();
		expect(first.listening()).toBe(0);
		first.say(XP);
		expect(afterGame.state).toBeNull();
		const second = enter();
		second.say(levelUp(BETO, 8));
		expect(afterGame.state?.others).toHaveLength(1);
		enter();
		expect(afterGame.state).toBeNull();
		expect(second.listening()).toBe(0);
	});
});

describe('the player’s session after a level up', () => {
	it('is renewed once for news that raised the player’s level', () => {
		const { enter, renewals } = setup();
		enter().say(LEVEL_UP);
		expect(renewals()).toBe(1);
	});

	it('is renewed again for the next news that raised it, once each', () => {
		const { enter, renewals } = setup();
		const room = enter();
		room.say(LEVEL_UP);
		room.say(levelUp(BETO, 8));
		room.say({ ...LEVEL_UP, levelFrom: 5, level: 6 });
		expect(renewals()).toBe(2);
	});

	it('isn’t renewed for news that didn’t raise it', () => {
		const { enter, renewals } = setup();
		const room = enter();
		room.say(XP);
		room.say(ACHIEVEMENT);
		room.say(levelUp(BETO, 8));
		room.say(levelUp(LUNA, 8));
		expect(renewals()).toBe(0);
	});

	it('leaves a renewal that fails as it is, with the card shown', async () => {
		const clock = fakeClock();
		const room = stay();
		const rooms = {
			subscribe(run: (state: RoomsState) => void) {
				run({ kind: 'room', room: REF, way: 'code', connection: room.connection });
				return () => {};
			},
		};
		const session = { renew: () => Promise.reject(new Error('offline')) };
		const afterGame = followAfterGame({
			rooms,
			session,
			shop: { earned: () => {} },
			timers: clock.timers,
		});
		room.say(LEVEL_UP);
		await Promise.resolve();
		expect(afterGame.state?.mine).toEqual(LEVEL_UP);
	});
});

describe('the player’s coins after a game', () => {
	it('tells the account’s shop what each of the player’s games gave them, once each', () => {
		const { enter, earned } = setup();
		const room = enter();
		const coins: ProgressMessage = { ...XP, coins: 12 };
		room.say(coins);
		room.say(levelUp(BETO, 8));
		room.say(STARTED);
		room.say(LEVEL_UP);
		expect(earned).toEqual([coins, LEVEL_UP]);
	});
});
