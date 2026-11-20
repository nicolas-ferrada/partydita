import type { RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { LEAVE_BEHIND_MS, leaveBehind } from './leaveBehind';

/** A stay that the test moves on, and what was asked of it. */
function fakeStay() {
	let state: RoomConnectionState = { phase: 'connecting' };
	const runs = new Set<(state: RoomConnectionState) => void>();
	const asked: string[] = [];
	const set = (next: RoomConnectionState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	return {
		connection: {
			subscribe(run: (state: RoomConnectionState) => void) {
				runs.add(run);
				run(state);
				return () => runs.delete(run);
			},
			// As the room's connection does: in the room, it tells the room, and the stay is over.
			leave() {
				asked.push(state.phase === 'in' ? 'leave, telling the room' : 'leave');
				set({ phase: 'out', exit: { why: 'left' } });
			},
		},
		set,
		asked,
		listening: () => runs.size,
	};
}

/** Timers that run only when the test moves the time on. */
function fakeTimers() {
	let last = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	let now = 0;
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
			now += ms;
			for (const [id, timer] of [...due]) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
	};
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const ROOM = { view: {} } as RoomSnapshot;

describe('a room left behind', () => {
	it('is told the player leaves once its socket lets them in, and nothing more', async () => {
		const stay = fakeStay();
		const clock = fakeTimers();
		leaveBehind(stay.connection, clock.timers);
		expect(stay.asked).toEqual([]);
		stay.set({ phase: 'in', room: ROOM });
		expect(stay.asked).toEqual(['leave, telling the room']);
		await settle();
		expect(stay.listening()).toBe(0);
		expect(clock.pending()).toBe(0);
	});

	it('at a live room’s door, closes without going through it', () => {
		const stay = fakeStay();
		leaveBehind(stay.connection, fakeTimers().timers);
		stay.set({ phase: 'door', streamers: ['Sol'] });
		expect(stay.asked).toEqual(['leave']);
	});

	it('that ends by itself, as a room that’s gone, is let go', async () => {
		const stay = fakeStay();
		const clock = fakeTimers();
		leaveBehind(stay.connection, clock.timers);
		stay.set({ phase: 'out', exit: { why: 'gone' } });
		await settle();
		expect(stay.listening()).toBe(0);
		expect(clock.pending()).toBe(0);
	});

	it('called off on its way, closes with nothing told, and letting the player in changes nothing', async () => {
		const stay = fakeStay();
		const clock = fakeTimers();
		const callOff = leaveBehind(stay.connection, clock.timers);
		callOff();
		expect(stay.asked).toEqual(['leave']);
		await settle();
		expect(stay.listening()).toBe(0);
		expect(clock.pending()).toBe(0);
		stay.set({ phase: 'in', room: ROOM });
		callOff();
		expect(stay.asked).toEqual(['leave']);
	});

	it('called off once it’s over, does nothing more', () => {
		const stay = fakeStay();
		const callOff = leaveBehind(stay.connection, fakeTimers().timers);
		stay.set({ phase: 'in', room: ROOM });
		callOff();
		expect(stay.asked).toEqual(['leave, telling the room']);
	});

	it('is given up on once it took too long to let the player in', async () => {
		const stay = fakeStay();
		const clock = fakeTimers();
		leaveBehind(stay.connection, clock.timers);
		clock.advance(LEAVE_BEHIND_MS - 1);
		expect(stay.asked).toEqual([]);
		clock.advance(1);
		expect(stay.asked).toEqual(['leave']);
		await settle();
		expect(stay.listening()).toBe(0);
		// Letting the player in afterwards changes nothing.
		stay.set({ phase: 'in', room: ROOM });
		expect(stay.asked).toEqual(['leave']);
	});
});
