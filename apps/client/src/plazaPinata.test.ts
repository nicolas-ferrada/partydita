import type { RoomConnection, RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type { PinataView } from '@partydita/plaza';
import type { Moment, Pinata, ServerMessage, Toys } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createPlazaPinata, pinataView, type PinataPlaza, type PinataState } from './plazaPinata';
import type { RoomsState } from './rooms';

const ME = 'p-ana';
const BETO = 'p-beto';
/** The server's clock as the test starts. */
const START = 1_000_000;

describe('pinataView', () => {
	it('draws a hanging one with the room’s count', () => {
		expect(pinataView({ hits: 3, of: 12 }, START)).toEqual({ hanging: true, hits: 3, of: 12 });
		expect(pinataView({ hits: 0, of: 12 }, null)).toEqual({ hanging: true, hits: 0, of: 12 });
	});

	it('keeps a broken one down until its next, and a new one whole from then on', () => {
		const broken: Pinata = { hits: 12, of: 12, next: START + 5_000 };
		expect(pinataView(broken, START)).toEqual({ hanging: false });
		expect(pinataView(broken, START + 4_999)).toEqual({ hanging: false });
		expect(pinataView(broken, START + 5_000)).toEqual({ hanging: true, hits: 0, of: 12 });
		expect(pinataView(broken, null)).toEqual({ hanging: false });
	});

	it('draws none without one', () => {
		expect(pinataView(undefined, START)).toBeNull();
	});
});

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
		/** The server's time now. */
		serverNow: () => START + now,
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
		waiting: () => due.size,
	};
}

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

/**
 * A room connection the test drives: its toys move as the room's messages come, before they're
 * heard, as the connection's own do.
 */
function fakeConnection(serverNow: () => number) {
	let state: RoomConnectionState = { phase: 'connecting' };
	let toys: Toys | null = null;
	const runs = new Set<(state: RoomConnectionState) => void>();
	const listeners = new Set<(message: ServerMessage) => void>();
	const sent: Moment[] = [];
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		onMessage(listener: (message: ServerMessage) => void) {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		moment(moment: Moment) {
			if (state.phase !== 'in') return false;
			sent.push(moment);
			return true;
		},
		clock: { now: serverNow },
		get toys() {
			return toys;
		},
	} as unknown as RoomConnection;
	const hear = (message: ServerMessage): void => {
		for (const listener of [...listeners]) listener(message);
	};
	return {
		connection,
		sent,
		set(next: RoomConnectionState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
		/** A `welcome` with the piñata as the room has it. */
		welcome(pinata: Pinata, audience = false) {
			toys = audience ? null : { pinata };
			state = { phase: 'in', room: room(audience) };
			for (const run of [...runs]) run(state);
		},
		hit(id: string, hits: number, of: number) {
			toys = { pinata: { hits, of } };
			hear({ t: 'plaza', id, kind: 'hit', hits, of } as ServerMessage);
		},
		broke(id: string, next: number) {
			const of = toys?.pinata.of ?? 0;
			toys = { pinata: { hits: of, of, next } };
			hear({ t: 'plaza', id, kind: 'break', next } as ServerMessage);
		},
		gesture(id: string) {
			hear({ t: 'plaza', id, kind: 'gesture', gesture: 'wave' } as ServerMessage);
		},
		listening: () => listeners.size,
	};
}

/** A plaza that keeps what it was told to draw, and that the test puts the player near, or taps. */
function fakePlaza() {
	const drawn: (readonly [PinataView | null, string | undefined])[] = [];
	const nears = new Set<(near: boolean) => void>();
	const taps = new Set<() => void>();
	const plaza: PinataPlaza = {
		setPinata: (view, by) => void drawn.push([view, by]),
		watchNearPinata(listener) {
			nears.add(listener);
			listener(false);
			return () => void nears.delete(listener);
		},
		onPinataTap(listener) {
			taps.add(listener);
			return () => void taps.delete(listener);
		},
	};
	return {
		plaza,
		drawn,
		last: () => drawn.at(-1),
		near(near: boolean) {
			for (const listener of [...nears]) listener(near);
		},
		tap() {
			for (const listener of [...taps]) listener();
		},
		listening: () => nears.size + taps.size,
	};
}

function setUp() {
	const clock = fakeClock();
	const stay = fakeConnection(clock.serverNow);
	const runs = new Set<(state: RoomsState) => void>();
	let rooms: RoomsState = { kind: 'finding', way: 'mine' } as RoomsState;
	const goTo = (next: RoomsState) => {
		rooms = next;
		for (const run of [...runs]) run(rooms);
	};
	const pinata = createPlazaPinata({
		rooms: {
			subscribe(run) {
				runs.add(run);
				run(rooms);
				return () => void runs.delete(run);
			},
		},
		timers: clock.timers,
	});
	const states: PinataState[] = [];
	pinata.subscribe((state) => states.push(state));
	/** Into the room, as one of its members or its audience, with the piñata as the room has it. */
	const enter = (now: Pinata = { hits: 0, of: 10 }, audience = false) => {
		goTo({ kind: 'room', connection: stay.connection } as RoomsState);
		stay.welcome(now, audience);
	};
	return { clock, stay, pinata, states, enter, goTo };
}

describe('createPlazaPinata', () => {
	it('draws the room’s piñata for one of its members, cracked by its count, as they come in', () => {
		const { pinata, enter } = setUp();
		const { plaza, drawn, last } = fakePlaza();
		pinata.attach(plaza);
		expect(drawn).toEqual([[null, undefined]]);
		enter({ hits: 4, of: 10 });
		expect(last()).toEqual([{ hanging: true, hits: 4, of: 10 }, undefined]);
	});

	it('draws none for the audience, or out of a room', () => {
		const { stay, pinata, enter, goTo } = setUp();
		const { plaza, last } = fakePlaza();
		pinata.attach(plaza);
		enter({ hits: 4, of: 10 }, true);
		expect(last()).toEqual([null, undefined]);
		stay.welcome({ hits: 4, of: 10 });
		expect(last()?.[0]).not.toBeNull();
		goTo({ kind: 'finding', way: 'mine' } as RoomsState);
		expect(last()).toEqual([null, undefined]);
		expect(stay.listening()).toBe(0);
	});

	it('draws each hit as the room counts it, by whoever made it, the player’s own included', () => {
		const { stay, pinata, enter } = setUp();
		const { plaza, last } = fakePlaza();
		pinata.attach(plaza);
		enter();
		stay.hit(BETO, 1, 10);
		expect(last()).toEqual([{ hanging: true, hits: 1, of: 10 }, BETO]);
		stay.hit(ME, 2, 10);
		expect(last()).toEqual([{ hanging: true, hits: 2, of: 10 }, ME]);
	});

	it('draws the break where the room says, and the next one whole at its time, on the server’s clock', () => {
		const { clock, stay, pinata, enter } = setUp();
		const { plaza, drawn, last } = fakePlaza();
		pinata.attach(plaza);
		enter({ hits: 9, of: 10 });
		stay.broke(BETO, clock.serverNow() + 8_000);
		expect(last()).toEqual([{ hanging: false }, BETO]);
		const before = drawn.length;
		clock.advance(7_999);
		expect(drawn).toHaveLength(before);
		clock.advance(1);
		expect(last()).toEqual([{ hanging: true, hits: 0, of: 10 }, undefined]);
		expect(clock.waiting()).toBe(0);
	});

	it('keeps a late joiner’s piñata down until the next one hangs', () => {
		const { clock, pinata, enter } = setUp();
		const { plaza, last } = fakePlaza();
		pinata.attach(plaza);
		enter({ hits: 10, of: 10, next: clock.serverNow() + 3_000 });
		expect(last()).toEqual([{ hanging: false }, undefined]);
		clock.advance(3_000);
		expect(last()).toEqual([{ hanging: true, hits: 0, of: 10 }, undefined]);
	});

	it('swings only from within reach, one hit to the room each time, drawn once the room counts it', () => {
		const { stay, pinata, states, enter } = setUp();
		const view = fakePlaza();
		pinata.attach(view.plaza);
		enter();
		pinata.swing();
		expect(stay.sent).toEqual([]);
		view.near(true);
		expect(pinata.state.near).toBe(true);
		pinata.swing();
		view.tap();
		expect(stay.sent).toEqual([{ kind: 'hit' }, { kind: 'hit' }]);
		// Nothing drawn of its own: the room's count is what shows.
		expect(view.last()).toEqual([{ hanging: true, hits: 0, of: 10 }, undefined]);
		view.near(false);
		pinata.swing();
		expect(stay.sent).toHaveLength(2);
		expect(states.map(({ near }) => near)).toEqual([false, true, false]);
	});

	it('offers no swing to the audience, nor while no plaza draws it', () => {
		const { stay, pinata, enter } = setUp();
		const view = fakePlaza();
		const letGo = pinata.attach(view.plaza);
		enter({ hits: 0, of: 10 }, true);
		view.near(true);
		expect(pinata.state.near).toBe(false);
		pinata.swing();
		expect(stay.sent).toEqual([]);
		stay.welcome({ hits: 0, of: 10 });
		expect(pinata.state.near).toBe(true);
		letGo();
		expect(pinata.state.near).toBe(false);
		expect(view.listening()).toBe(0);
		pinata.swing();
		expect(stay.sent).toEqual([]);
	});

	it('keeps it drawn while the room opens again, and redraws it from a fresh welcome', () => {
		const { stay, pinata, enter } = setUp();
		const { plaza, drawn, last } = fakePlaza();
		pinata.attach(plaza);
		enter({ hits: 2, of: 10 });
		const before = drawn.length;
		stay.set({ phase: 'reconnecting', room: room() });
		expect(drawn).toHaveLength(before);
		stay.welcome({ hits: 5, of: 10 });
		expect(last()).toEqual([{ hanging: true, hits: 5, of: 10 }, undefined]);
	});

	it('ignores the room’s other moments', () => {
		const { stay, pinata, enter } = setUp();
		const { plaza, drawn } = fakePlaza();
		pinata.attach(plaza);
		enter();
		const before = drawn.length;
		stay.gesture(BETO);
		expect(drawn).toHaveLength(before);
	});

	it('draws in the plaza attached last, which takes over from the one before', () => {
		const { stay, pinata, enter } = setUp();
		const first = fakePlaza();
		const second = fakePlaza();
		const letFirstGo = pinata.attach(first.plaza);
		enter({ hits: 1, of: 10 });
		pinata.attach(second.plaza);
		expect(second.last()).toEqual([{ hanging: true, hits: 1, of: 10 }, undefined]);
		const before = first.drawn.length;
		stay.hit(BETO, 2, 10);
		expect(first.drawn).toHaveLength(before);
		expect(second.last()).toEqual([{ hanging: true, hits: 2, of: 10 }, BETO]);
		first.near(true);
		expect(pinata.state.near).toBe(false);
		letFirstGo();
		second.near(true);
		expect(pinata.state.near).toBe(true);
	});
});
