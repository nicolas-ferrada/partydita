import type { RoomSnapshot, StreamStayState } from '@partydita/core';
import type { GameState, RoomView, ServerMessage } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { reloadIntoNewer } from './newerBuild';

const OWNER = 'p-luna';

/** A store a test sets, as the stay and the version watch are. */
function store<Value>(value: Value) {
	const runs = new Set<(value: Value) => void>();
	return {
		subscribe(run: (value: Value) => void) {
			runs.add(run);
			run(value);
			return () => void runs.delete(run);
		},
		set(next: Value) {
			value = next;
			for (const run of [...runs]) run(value);
		},
	};
}

const GAME: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };

/** The owner's room, in its lobby or with `game` running. */
function inRoom(game: GameState | null = null): StreamStayState {
	const view = { id: 'room-1', players: [], game } as unknown as RoomView;
	const room: RoomSnapshot = { you: OWNER, seq: 1, view, private: null, online: [], watch: true };
	return { phase: 'in', room };
}

function setUp(state: StreamStayState = { phase: 'waiting' }) {
	const stay = store(state);
	const listeners = new Set<(message: ServerMessage) => void>();
	const newer = store(false);
	let checks = 0;
	let reloads = 0;
	reloadIntoNewer({
		version: { subscribe: newer.subscribe, check: () => void (checks += 1) },
		stay: {
			subscribe: stay.subscribe,
			onMessage(listener) {
				listeners.add(listener);
				return () => void listeners.delete(listener);
			},
		},
		reload: () => void (reloads += 1),
	});
	return {
		stay,
		newer,
		hear(message: ServerMessage) {
			for (const listener of [...listeners]) listener(message);
		},
		checks: () => checks,
		reloads: () => reloads,
	};
}

const WELCOME = { t: 'welcome' } as unknown as ServerMessage;

describe('reloadIntoNewer', () => {
	it.each<[string, StreamStayState]>([
		['waiting', { phase: 'waiting' }],
		['in a lobby', inRoom()],
		['with a link that no longer works', { phase: 'bad_link' }],
	])('reloads once a newer build is out, %s', (_where, state) => {
		const { newer, reloads } = setUp(state);
		expect(reloads()).toBe(0);
		newer.set(true);
		expect(reloads()).toBe(1);
	});

	it('never reloads during a game, and does as soon as it ends', () => {
		const { stay, newer, reloads } = setUp(inRoom(GAME));
		newer.set(true);
		stay.set(inRoom({ ...GAME, phase: 'reveal' }));
		expect(reloads()).toBe(0);
		stay.set(inRoom());
		expect(reloads()).toBe(1);
	});

	it('reloads only once', () => {
		const { stay, newer, reloads } = setUp();
		newer.set(true);
		stay.set(inRoom());
		stay.set({ phase: 'waiting' });
		expect(reloads()).toBe(1);
	});

	it('asks for a check as a game ends', () => {
		const { stay, checks } = setUp(inRoom());
		stay.set(inRoom(GAME));
		expect(checks()).toBe(0);
		stay.set(inRoom());
		expect(checks()).toBe(1);
	});

	it('asks for a check each time the room welcomes it again, as after a deploy', () => {
		const { hear, checks } = setUp(inRoom());
		hear(WELCOME);
		expect(checks()).toBe(0);
		hear({ t: 'presence', online: [] } as ServerMessage);
		hear(WELCOME);
		hear(WELCOME);
		expect(checks()).toBe(2);
	});
});
