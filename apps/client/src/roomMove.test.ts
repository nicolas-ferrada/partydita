import type { RoomConnection, RoomSnapshot } from '@partydita/core';
import type { RoomPlayer, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { Step } from './maintenance';
import { createRoomMove, type Asking, type MoveState } from './roomMove';
import type { Found, RoomsState } from './rooms';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const BOT = '@bot:1';
const HERE: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const THERE: RoomRef = { roomId: '7c1e'.repeat(16), code: 'ZQWD' };

const person = (id: string, bot = false): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: bot ? 'bot' : 'web',
	avatar: null,
	character: null,
	level: bot ? null : 1,
});

/**
 * The room Luna is in, with `others`, those of them in `online` here now, and `watching` in its
 * audience; Luna herself in it where `inAudience`.
 */
function room({
	others = [],
	online = [],
	watching = 0,
	inAudience = false,
}: {
	others?: readonly RoomPlayer[];
	online?: readonly string[];
	watching?: number;
	inAudience?: boolean;
} = {}): RoomSnapshot {
	const view: RoomView = {
		id: HERE.roomId,
		code: HERE.code,
		seq: 1,
		step: 0,
		hostId: LUNA,
		contentLocale: 'en',
		players: [...(inAudience ? [] : [person(LUNA)]), ...others],
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: watching,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
	return {
		you: LUNA,
		seq: 1,
		view,
		private: null,
		online: [...(inAudience ? [] : [LUNA]), ...online],
		...(inAudience ? { audience: { points: 0 } } : {}),
	};
}

/** A stay in a room, which says it's in it as `snapshot` has it, or still opening it. */
const stayIn = (snapshot: RoomSnapshot | undefined): RoomConnection =>
	({
		state: snapshot ? { phase: 'in', room: snapshot } : { phase: 'connecting' },
	}) as unknown as RoomConnection;

/**
 * The player's rooms, in HERE as `snapshot` has it, whose looks for a code answer as `answers`
 * say in order, or else with THERE; and the move, with what it did.
 */
function setUp(snapshot: RoomSnapshot | undefined, ...answers: (Found | Promise<Found>)[]) {
	let state: RoomsState = { kind: 'room', room: HERE, way: 'mine', connection: stayIn(snapshot) };
	const runs = new Set<(state: RoomsState) => void>();
	const set = (next: RoomsState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	const looked: string[] = [];
	const done: string[] = [];
	const steps: Step[] = [];
	const rooms = {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		get state() {
			return state;
		},
		find: (code: string) => {
			looked.push(code);
			return Promise.resolve(answers.shift() ?? { room: THERE });
		},
		move: (to: RoomRef) => {
			done.push(`move ${to.code}`);
			set({ kind: 'room', room: to, way: 'code', connection: stayIn(undefined) });
		},
	};
	const move = createRoomMove({
		rooms,
		onMove: () => done.push('close'),
		onMaintenance: (step) => steps.push(step),
	});
	const seen: MoveState[] = [];
	move.subscribe((now) => seen.push(now));
	return { rooms, move, looked, done, steps, seen, set };
}

describe('a code typed in a room', () => {
	it('alone, takes the player to its room in one step, with no question', async () => {
		const { move, looked, done, seen } = setUp(room());
		await move.join(' zqwd ');
		expect(looked).toEqual([THERE.code]);
		// What showed the room closes as it's left.
		expect(done).toEqual(['close', `move ${THERE.code}`]);
		expect(seen).toEqual([{ kind: 'idle' }, { kind: 'finding' }, { kind: 'idle' }]);
	});

	it('with only bots, or with others away, moves with no question too', async () => {
		const withBots = setUp(room({ others: [person(BOT, true)], online: [BOT] }));
		await withBots.move.join('zqwd');
		expect(withBots.done).toEqual(['close', `move ${THERE.code}`]);
		const withAway = setUp(room({ others: [person(SOL)], online: [] }));
		await withAway.move.join('zqwd');
		expect(withAway.done).toEqual(['close', `move ${THERE.code}`]);
	});

	it('counts the player alone in the room’s audience as nobody else', async () => {
		const { move, done } = setUp(room({ inAudience: true, watching: 1 }));
		await move.join('zqwd');
		expect(done).toEqual(['close', `move ${THERE.code}`]);
	});

	it('moves with no question while the room opens, before it says who’s there', async () => {
		const { move, done } = setUp(undefined);
		await move.join('zqwd');
		expect(done).toEqual(['close', `move ${THERE.code}`]);
	});

	it('with a person here now, asks first, and "Go" moves the player', async () => {
		const { move, done } = setUp(room({ others: [person(SOL)], online: [SOL] }));
		await move.join('zqwd');
		expect(move.state).toEqual({ kind: 'asking', room: THERE });
		expect(done).toEqual([]);
		move.go();
		expect(done).toEqual(['close', `move ${THERE.code}`]);
		expect(move.state).toEqual({ kind: 'idle' });
	});

	it('with anyone in the room’s audience, asks first', async () => {
		const { move, done } = setUp(room({ watching: 2 }));
		await move.join('zqwd');
		expect(move.state).toEqual({ kind: 'asking', room: THERE });
		expect(done).toEqual([]);
	});

	it('keeps the player where they are on "Stay", Escape or B', async () => {
		const { move, done } = setUp(room({ others: [person(SOL)], online: [SOL] }));
		await move.join('zqwd');
		expect(move.back()).toBe(true);
		expect(move.state).toEqual({ kind: 'idle' });
		// Nothing asks any more: Back goes on to what's under it.
		expect(move.back()).toBe(false);
		move.go();
		expect(done).toEqual([]);
	});

	it.each([
		{ failure: 'room.notFound' },
		{ failure: 'room.tooManyAttempts' },
		{ failure: 'failure.offline' },
	] as const)('that finds no room says $failure, and the player stays', async ({ failure }) => {
		const { move, done } = setUp(room(), { failure });
		await move.join('zqwd');
		expect(move.state).toEqual({ kind: 'failed', failure });
		expect(done).toEqual([]);
	});

	it('that isn’t a code says so, without spending a try on it', async () => {
		const { move, looked } = setUp(room());
		for (const typed of ['', 'zqw', 'zqwd5', 'zq wd']) {
			await move.join(typed);
			expect(move.state).toEqual({ kind: 'failed', failure: 'room.badCode' });
		}
		expect(looked).toEqual([]);
	});

	it('that is the room’s own says the player is already there, without looking for it', async () => {
		const { move, looked, done } = setUp(room());
		await move.join(' kmrt');
		expect(move.state).toEqual({ kind: 'failed', failure: 'room.here' });
		expect(looked).toEqual([]);
		expect(done).toEqual([]);
	});

	it('takes one press at a time, and none while the question asks', async () => {
		let answer: (found: Found) => void = () => {};
		const { move, looked } = setUp(
			room({ others: [person(SOL)], online: [SOL] }),
			new Promise<Found>((resolve) => (answer = resolve)),
		);
		const first = move.join('zqwd');
		await move.join('abcd');
		answer({ room: THERE });
		await first;
		await move.join('abcd');
		expect(looked).toEqual([THERE.code]);
		expect(move.state).toEqual({ kind: 'asking', room: THERE });
	});

	it('drops what it finds once the player is no longer where they typed it', async () => {
		let answer: (found: Found) => void = () => {};
		const { move, done, set } = setUp(room(), new Promise<Found>((resolve) => (answer = resolve)));
		const joining = move.join('zqwd');
		// The host took the player out meanwhile, and home has them.
		set({ kind: 'finding', way: 'mine', back: 'room.removed' });
		expect(move.state).toEqual({ kind: 'idle' });
		answer({ room: THERE });
		await joining;
		expect(done).toEqual([]);
		expect(move.state).toEqual({ kind: 'idle' });
	});

	it('closes the question as the stay ends', async () => {
		const { move, set } = setUp(room({ others: [person(SOL)], online: [SOL] }));
		await move.join('zqwd');
		set({ kind: 'failed', failure: 'room.blocked' });
		expect(move.state).toEqual({ kind: 'idle' });
	});

	it('does nothing out of a room', async () => {
		const { move, looked, set } = setUp(room());
		set({ kind: 'failed', failure: 'room.serversFull' });
		await move.join('zqwd');
		expect(looked).toEqual([]);
		expect(move.state).toEqual({ kind: 'idle' });
	});

	it('meets the maintenance screen, whose "Try again" looks for it again', async () => {
		const { move, looked, done, steps } = setUp(room(), { maintenance: true });
		await move.join('zqwd');
		expect(move.state).toEqual({ kind: 'idle' });
		expect(steps).toHaveLength(1);
		await steps[0]?.();
		expect(looked).toEqual([THERE.code, THERE.code]);
		expect(done).toEqual(['close', `move ${THERE.code}`]);
	});

	it('forgets why it took the player nowhere as the panel closes, and nothing else', async () => {
		const failing = setUp(room(), { failure: 'room.notFound' });
		await failing.move.join('zqwd');
		failing.move.clear();
		expect(failing.move.state).toEqual({ kind: 'idle' });
		const asking = setUp(room({ watching: 1 }));
		await asking.move.join('zqwd');
		asking.move.clear();
		expect(asking.move.state).toEqual({ kind: 'asking', room: THERE });
	});
});

describe('another way out of the room, as a private room’s to a public room', () => {
	/** What the question says on the web, where it asks only with someone else in the room. */
	const LEAVING: Asking = { leaving: true, named: false };

	it('asks the question, and its "Go" goes that way, nothing moved by the question itself', () => {
		const { move, done } = setUp(room({ watching: 1 }));
		const went: string[] = [];
		move.ask(() => went.push('public'), LEAVING);
		expect(move.state).toMatchObject({ kind: 'asking', leaving: true, named: false });
		expect(went).toEqual([]);
		move.go();
		expect(went).toEqual(['public']);
		expect(move.state).toEqual({ kind: 'idle' });
		// The way moves the player itself, and closes what showed the room.
		expect(done).toEqual([]);
	});

	it('keeps the player where they are on "Stay", Escape or B', () => {
		const { move } = setUp(room({ watching: 1 }));
		const went: string[] = [];
		move.ask(() => went.push('public'), LEAVING);
		expect(move.back()).toBe(true);
		move.go();
		expect(went).toEqual([]);
	});

	it('asks nothing while a code’s room is on its way or the question asks, nor out of a room', async () => {
		let answer: (found: Found) => void = () => {};
		const { move, set } = setUp(room(), new Promise<Found>((resolve) => (answer = resolve)));
		const went: string[] = [];
		const joining = move.join('zqwd');
		move.ask(() => went.push('finding'), LEAVING);
		expect(move.state).toEqual({ kind: 'finding' });
		answer({ failure: 'room.notFound' });
		await joining;
		move.ask(() => went.push('first'), LEAVING);
		move.ask(() => went.push('second'), LEAVING);
		move.go();
		expect(went).toEqual(['first']);
		set({ kind: 'failed', failure: 'room.serversFull' });
		move.ask(() => went.push('out'), LEAVING);
		expect(move.state).toEqual({ kind: 'idle' });
	});

	it('says what the way asks it to: inside an Activity, the nickname, alone too', () => {
		const { move } = setUp(room());
		const went: string[] = [];
		move.ask(() => went.push('public'), { leaving: false, named: true });
		expect(move.state).toMatchObject({ kind: 'asking', leaving: false, named: true });
		move.go();
		expect(went).toEqual(['public']);
	});

	it('closes the question as the stay ends', () => {
		const { move, set } = setUp(room({ watching: 1 }));
		const went: string[] = [];
		move.ask(() => went.push('public'), LEAVING);
		set({ kind: 'failed', failure: 'room.blocked' });
		expect(move.state).toEqual({ kind: 'idle' });
		move.go();
		expect(went).toEqual([]);
	});
});
