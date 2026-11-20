import type { RoomConnection, RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type { Moment, PlazaMessage, PlazaPhrase, ServerMessage } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createPlazaMoments, PHRASE_MS, type MomentPlaza, type MomentsState } from './plazaMoments';
import type { RoomsState } from './rooms';

const ME = 'p-ana';
const BETO = 'p-beto';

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

/** A plaza message without its type, for each kind. */
type MomentOf<M> = M extends PlazaMessage ? Omit<M, 't'> : never;

/** A room connection the test drives, which takes the player's moments while `takes` says so. */
function fakeConnection() {
	let state: RoomConnectionState = { phase: 'connecting' };
	const runs = new Set<(state: RoomConnectionState) => void>();
	const listeners = new Set<(message: ServerMessage) => void>();
	const sent: Moment[] = [];
	// What hears the room refuse each moment sent, if anything does.
	const refusals: (((code: string) => void) | undefined)[] = [];
	const control = { takes: true };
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
			refusals.push(refused);
			return true;
		},
	} as unknown as RoomConnection;
	return {
		connection,
		sent,
		control,
		/** The room refuses the last moment sent with `code`. */
		refuse: (code: string) => refusals.at(-1)?.(code),
		/** Whether anything hears the room refuse the last moment sent. */
		heard: () => refusals.at(-1) !== undefined,
		set(next: RoomConnectionState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
		receive(message: MomentOf<PlazaMessage>) {
			for (const listener of [...listeners]) listener({ t: 'plaza', ...message } as ServerMessage);
		},
		listening: () => listeners.size,
	};
}

/** A plaza that keeps what it was told to draw. */
function fakePlaza() {
	const drawn: string[] = [];
	const plaza: MomentPlaza = {
		gesture: (id, gesture) => void drawn.push(`${id} ${gesture}`),
		say: (id, text) => void drawn.push(`${id}: ${text ?? '-'}`),
	};
	return { plaza, drawn };
}

const WORDS = (phrase: PlazaPhrase): string => `«${phrase}»`;

function setUp() {
	const clock = fakeClock();
	const stay = fakeConnection();
	const locked: string[] = [];
	const runs = new Set<(state: RoomsState) => void>();
	let rooms: RoomsState = { kind: 'finding', way: 'mine' } as RoomsState;
	const goTo = (next: RoomsState) => {
		rooms = next;
		for (const run of [...runs]) run(rooms);
	};
	const moments = createPlazaMoments({
		rooms: {
			subscribe(run) {
				runs.add(run);
				run(rooms);
				return () => void runs.delete(run);
			},
		},
		timers: clock.timers,
		onLocked: () => void locked.push('locked'),
	});
	const states: MomentsState[] = [];
	moments.subscribe((state) => states.push(state));
	/** Into the room, as one of its members or its audience. */
	const enter = (audience = false) => {
		goTo({ kind: 'room', connection: stay.connection } as RoomsState);
		stay.set({ phase: 'in', room: room(audience) });
	};
	return { clock, stay, moments, states, enter, goTo, locked };
}

describe('createPlazaMoments', () => {
	it('opens only to one of the members of a room the player is in', () => {
		const { stay, moments, enter, goTo } = setUp();
		expect(moments.state.open).toBe(false);
		goTo({ kind: 'room', connection: stay.connection } as RoomsState);
		expect(moments.state.open).toBe(false);
		stay.set({ phase: 'in', room: room() });
		expect(moments.state.open).toBe(true);
		stay.set({ phase: 'reconnecting', room: room() });
		expect(moments.state.open).toBe(false);
		enter(true);
		expect(moments.state.open).toBe(false);
		goTo({ kind: 'finding', way: 'mine' } as RoomsState);
		expect(moments.state.open).toBe(false);
		expect(stay.listening()).toBe(0);
	});

	it('sends the player’s gesture, and plays it on their avatar at once', () => {
		const { stay, moments, enter } = setUp();
		const { plaza, drawn } = fakePlaza();
		moments.attach(plaza, WORDS);
		moments.gesture('wave');
		expect(stay.sent).toEqual([]);
		enter();
		moments.gesture('wave');
		expect(stay.sent).toEqual([{ kind: 'gesture', gesture: 'wave' }]);
		expect(drawn).toEqual([`${ME} wave`]);
	});

	it('says the player’s phrase at once, over them and in the list, until it’s time to go', () => {
		const { clock, stay, moments, enter } = setUp();
		const { plaza, drawn } = fakePlaza();
		moments.attach(plaza, WORDS);
		enter();
		moments.phrase('good_game');
		expect(stay.sent).toEqual([{ kind: 'phrase', phrase: 'good_game' }]);
		expect(drawn).toEqual([`${ME}: «good_game»`]);
		expect([...moments.state.said]).toEqual([[ME, 'good_game']]);
		clock.advance(PHRASE_MS - 1);
		expect(moments.state.said.size).toBe(1);
		clock.advance(1);
		expect(moments.state.said.size).toBe(0);
		expect(drawn).toEqual([`${ME}: «good_game»`, `${ME}: -`]);
	});

	it('tells a gesture the room refuses as not the player’s, and drops any other refusal', () => {
		const { stay, moments, enter, locked } = setUp();
		enter();
		moments.gesture('bow');
		expect(stay.sent).toEqual([{ kind: 'gesture', gesture: 'bow' }]);
		stay.refuse('rate_limited');
		expect(locked).toEqual([]);
		stay.refuse('locked_gesture');
		expect(locked).toEqual(['locked']);
		moments.phrase('hello');
		expect(stay.heard()).toBe(false);
	});

	it('shows nothing of a moment that couldn’t go out', () => {
		const { stay, moments, enter } = setUp();
		const { plaza, drawn } = fakePlaza();
		moments.attach(plaza, WORDS);
		enter();
		stay.control.takes = false;
		moments.gesture('dance');
		moments.phrase('hello');
		expect(drawn).toEqual([]);
		expect(moments.state.said.size).toBe(0);
	});

	it('draws the others’ gestures and phrases on whoever made them', () => {
		const { stay, moments, enter } = setUp();
		const { plaza, drawn } = fakePlaza();
		moments.attach(plaza, WORDS);
		enter();
		stay.receive({ id: BETO, kind: 'gesture', gesture: 'clap' });
		stay.receive({ id: BETO, kind: 'phrase', phrase: 'one_more' });
		expect(drawn).toEqual([`${BETO} clap`, `${BETO}: «one_more»`]);
		expect([...moments.state.said]).toEqual([[BETO, 'one_more']]);
	});

	it('ignores an id it doesn’t know, the player’s own coming back, and the toys’ moments', () => {
		const { stay, moments, enter } = setUp();
		const { plaza, drawn } = fakePlaza();
		moments.attach(plaza, WORDS);
		enter();
		stay.receive({ id: BETO, kind: 'gesture', gesture: 'moonwalk' });
		stay.receive({ id: BETO, kind: 'phrase', phrase: 'see_you' });
		stay.receive({ id: ME, kind: 'phrase', phrase: 'hello' });
		stay.receive({ id: BETO, kind: 'hit', hits: 1, of: 10 });
		expect(drawn).toEqual([]);
		expect(moments.state.said.size).toBe(0);
	});

	it('shows a speaker’s next phrase in place of the last, for its own few seconds', () => {
		const { clock, stay, moments, enter } = setUp();
		enter();
		stay.receive({ id: BETO, kind: 'phrase', phrase: 'hello' });
		clock.advance(PHRASE_MS - 1_000);
		stay.receive({ id: BETO, kind: 'phrase', phrase: 'lets_go' });
		clock.advance(PHRASE_MS - 1);
		expect([...moments.state.said]).toEqual([[BETO, 'lets_go']]);
		clock.advance(1);
		expect(moments.state.said.size).toBe(0);
	});

	it('draws the phrases showing in a plaza drawn later, in its words, and none in one let go', () => {
		const { stay, moments, enter } = setUp();
		enter();
		stay.receive({ id: BETO, kind: 'phrase', phrase: 'wait_for_me' });
		const later = fakePlaza();
		const letGo = moments.attach(later.plaza, WORDS);
		expect(later.drawn).toEqual([`${BETO}: «wait_for_me»`]);
		letGo();
		stay.receive({ id: BETO, kind: 'gesture', gesture: 'cheer' });
		expect(later.drawn).toEqual([`${BETO}: «wait_for_me»`]);
	});

	it('takes every phrase away as the stay ends or the player moves to the audience', () => {
		const { stay, moments, enter, goTo } = setUp();
		const { plaza, drawn } = fakePlaza();
		moments.attach(plaza, WORDS);
		enter();
		stay.receive({ id: BETO, kind: 'phrase', phrase: 'hello' });
		enter(true);
		expect(moments.state.said.size).toBe(0);
		expect(drawn.at(-1)).toBe(`${BETO}: -`);
		enter();
		stay.receive({ id: BETO, kind: 'phrase', phrase: 'hello' });
		goTo({ kind: 'finding', way: 'mine' } as RoomsState);
		expect(moments.state.said.size).toBe(0);
	});

	it('hears nothing from the room’s audience, which gets no moments', () => {
		const { stay, moments, enter } = setUp();
		enter(true);
		stay.receive({ id: BETO, kind: 'phrase', phrase: 'hello' });
		expect(moments.state.said.size).toBe(0);
	});
});
