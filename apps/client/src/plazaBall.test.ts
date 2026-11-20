import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { BallKick } from '@partydita/plaza';
import type { Kick, Moment, ServerMessage, Toys } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createPlazaBall, type BallPlaza } from './plazaBall';
import type { RoomsState } from './rooms';

const ME = 'p-ana';
const BETO = 'p-beto';

/** The room as a member's, or the audience's, has it. */
const room = (audience = false): RoomSnapshot =>
	({
		you: ME,
		seq: 1,
		view: { players: [] },
		private: null,
		online: [ME, BETO],
		...(audience ? { audience: { points: 0 } } : {}),
	}) as unknown as RoomSnapshot;

/** A room connection the test drives: its toys, its clock, and the moments it takes. */
function fakeConnection() {
	let state: RoomConnectionState = { phase: 'connecting' };
	const runs = new Set<(state: RoomConnectionState) => void>();
	const listeners = new Set<(message: ServerMessage) => void>();
	const sent: Moment[] = [];
	const refusals: (() => void)[] = [];
	const control: { takes: boolean; toys: Toys | null; now: number | null } = {
		takes: true,
		toys: null,
		now: null,
	};
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		get state() {
			return state;
		},
		onMessage(listener: (message: ServerMessage) => void) {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		moment(moment: Moment, refused?: (code: string) => void) {
			if (!control.takes) return false;
			sent.push(moment);
			refusals.push(() => refused?.('rate_limited'));
			return true;
		},
		get toys() {
			return control.toys;
		},
		clock: { now: () => control.now },
	} as unknown as RoomConnection;
	return {
		connection,
		sent,
		control,
		/** Refuses the `n`th moment sent, from 0. */
		refuse: (n: number) => refusals[n]?.(),
		set(next: RoomConnectionState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
		receive(message: ServerMessage) {
			for (const listener of [...listeners]) listener(message);
		},
		/** A kick the room passes on, from `id`. */
		kick(id: string, kick: Kick) {
			this.receive({ t: 'plaza', id, kind: 'kick', ...kick });
		},
	};
}

/** A plaza that keeps how it was told to roll the ball, and kicks it as the player would. */
function fakePlaza() {
	const rolled: { kick: BallKick | null; since: number | undefined }[] = [];
	const kickers = new Set<(kick: BallKick) => void>();
	const plaza: BallPlaza = {
		rollBall: (kick, since) => void rolled.push({ kick, since }),
		onKick(listener) {
			kickers.add(listener);
			return () => void kickers.delete(listener);
		},
	};
	return {
		plaza,
		rolled,
		kick: (kick: BallKick) => {
			for (const kicker of [...kickers]) kicker(kick);
		},
		kickers: () => kickers.size,
	};
}

function setUp() {
	const stay = fakeConnection();
	const runs = new Set<(state: RoomsState) => void>();
	let rooms: RoomsState = { kind: 'finding', way: 'mine' } as RoomsState;
	const goTo = (next: RoomsState) => {
		rooms = next;
		for (const run of [...runs]) run(rooms);
	};
	const ball = createPlazaBall({
		rooms: {
			subscribe(run) {
				runs.add(run);
				run(rooms);
				return () => void runs.delete(run);
			},
		},
	});
	/** Into the room, as one of its members or its audience. */
	const enter = (audience = false) => {
		goTo({ kind: 'room', connection: stay.connection } as RoomsState);
		stay.set({ phase: 'in', room: room(audience) });
	};
	return { stay, ball, enter, goTo };
}

/** A kick as the plaza makes it, a little off the room's centimetres and degrees. */
const RAW: BallKick = { at: { x: 2.604, z: 3.996 }, heading: 44.6, power: 0.8512 };
/** That kick in the room's shape. */
const SENT: Kick = { ball: [2.6, 4], dir: 45, power: 0.85 };
const AS_ROLLED: BallKick = { at: { x: 2.6, z: 4 }, heading: 45, power: 0.85 };
const BETOS: Kick = { ball: [-1, 2.5], dir: 180, power: 0.45 };

describe('createPlazaBall', () => {
	it('rolls the player’s kick at once out of a room, sending it nowhere', () => {
		const { stay, ball } = setUp();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		drawn.kick(RAW);
		expect(drawn.rolled).toEqual([{ kick: AS_ROLLED, since: 0 }]);
		expect(stay.sent).toEqual([]);
	});

	it('sends the player’s kick to the room in its shape, and rolls it at once as sent', () => {
		const { stay, ball, enter } = setUp();
		enter();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		drawn.kick(RAW);
		expect(stay.sent).toEqual([{ kind: 'kick', ...SENT }]);
		expect(drawn.rolled).toEqual([{ kick: AS_ROLLED, since: 0 }]);
	});

	it('rolls on as the room passes the player’s kick back', () => {
		const { stay, ball, enter } = setUp();
		enter();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		drawn.kick(RAW);
		stay.kick(ME, SENT);
		expect(drawn.rolled).toHaveLength(1);
	});

	it('rolls another member’s kick from where they kicked it, as it comes', () => {
		const { stay, ball, enter } = setUp();
		enter();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		stay.kick(BETO, BETOS);
		expect(drawn.rolled).toEqual([
			{ kick: { at: { x: -1, z: 2.5 }, heading: 180, power: 0.45 }, since: 0 },
		]);
	});

	it('rolls the kicks in the room’s order, the player’s own again after one the room took first', () => {
		const { stay, ball, enter } = setUp();
		enter();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		drawn.kick(RAW);
		stay.kick(BETO, BETOS);
		stay.kick(ME, SENT);
		expect(drawn.rolled.map(({ kick }) => kick?.heading)).toEqual([45, 180, 45]);
		expect(drawn.rolled.at(-1)).toEqual({ kick: AS_ROLLED, since: 0 });
	});

	it('rolls on the player’s latest kick as the room passes back the ones before it', () => {
		const { stay, ball, enter } = setUp();
		enter();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		drawn.kick(RAW);
		const second: BallKick = { at: { x: 4, z: 5 }, heading: 10, power: 0.45 };
		drawn.kick(second);
		stay.kick(ME, SENT);
		stay.kick(ME, { ball: [4, 5], dir: 10, power: 0.45 });
		expect(drawn.rolled.map(({ kick }) => kick?.heading)).toEqual([45, 10]);
	});

	it('drops a kick the room refuses quietly, the ball rolling it on, and takes the next', () => {
		const { stay, ball, enter } = setUp();
		enter();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		drawn.kick(RAW);
		stay.refuse(0);
		const next: BallKick = { at: { x: 4, z: 5 }, heading: 10, power: 0.45 };
		drawn.kick(next);
		stay.kick(ME, { ball: [4, 5], dir: 10, power: 0.45 });
		expect(drawn.rolled.map(({ kick }) => kick?.heading)).toEqual([45, 10]);
	});

	it('rolls a kick of the player’s the room passes back with nothing of theirs waiting', () => {
		const { stay, ball, enter } = setUp();
		enter();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		stay.kick(ME, SENT);
		expect(drawn.rolled).toEqual([{ kick: AS_ROLLED, since: 0 }]);
	});

	it('rolls the room’s last kick from when the room took it, as the player comes in', () => {
		const { stay, ball, goTo } = setUp();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		goTo({ kind: 'room', connection: stay.connection } as RoomsState);
		stay.control.toys = { pinata: { hits: 0, of: 10 }, kick: { ...BETOS, at: 10_000 } };
		stay.control.now = 12_500;
		stay.set({ phase: 'in', room: room() });
		stay.receive({ t: 'welcome' } as ServerMessage);
		expect(drawn.rolled).toEqual([
			{ kick: { at: { x: -1, z: 2.5 }, heading: 180, power: 0.45 }, since: 2.5 },
		]);
	});

	it('rests the ball at its spot as the player comes into a room nobody kicked it in', () => {
		const { stay, ball, enter } = setUp();
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		drawn.kick(RAW);
		enter();
		stay.control.toys = { pinata: { hits: 0, of: 10 } };
		stay.control.now = 1_000;
		stay.receive({ t: 'welcome' } as ServerMessage);
		expect(drawn.rolled.at(-1)).toEqual({ kick: null, since: 0 });
	});

	it('rolls the room’s last kick in a plaza drawn later, from when the room took it', () => {
		const { stay, ball, enter } = setUp();
		enter();
		stay.control.toys = { pinata: { hits: 0, of: 10 }, kick: { ...BETOS, at: 10_000 } };
		stay.control.now = 70_000;
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		expect(drawn.rolled).toEqual([
			{ kick: { at: { x: -1, z: 2.5 }, heading: 180, power: 0.45 }, since: 60 },
		]);
	});

	it('leaves a plaza drawn out of a room, or before the room’s toys came, as it is', () => {
		const { stay, ball, enter } = setUp();
		const out = fakePlaza();
		ball.attach(out.plaza);
		enter();
		const before = fakePlaza();
		ball.attach(before.plaza);
		expect(out.rolled).toEqual([]);
		expect(before.rolled).toEqual([]);
		expect(stay.sent).toEqual([]);
	});

	it('sends nothing from the room’s audience, whose ball is their own', () => {
		const { stay, ball, enter } = setUp();
		enter(true);
		const drawn = fakePlaza();
		ball.attach(drawn.plaza);
		drawn.kick(RAW);
		expect(stay.sent).toEqual([]);
		expect(drawn.rolled).toEqual([{ kick: AS_ROLLED, since: 0 }]);
	});

	it('lets a plaza go: its kicks and the room’s no longer reach it', () => {
		const { stay, ball, enter } = setUp();
		enter();
		const drawn = fakePlaza();
		const release = ball.attach(drawn.plaza);
		release();
		expect(drawn.kickers()).toBe(0);
		stay.kick(BETO, BETOS);
		expect(drawn.rolled).toEqual([]);
	});

	it('rolls in the plaza attached last, the one before let go of', () => {
		const { stay, ball, enter } = setUp();
		enter();
		const first = fakePlaza();
		const releaseFirst = ball.attach(first.plaza);
		const second = fakePlaza();
		ball.attach(second.plaza);
		releaseFirst();
		stay.kick(BETO, BETOS);
		expect(first.rolled).toEqual([]);
		expect(second.rolled).toHaveLength(1);
	});
});
