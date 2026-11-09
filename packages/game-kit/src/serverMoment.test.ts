import type { Timers } from '@partydita/core';
import { describe, expect, it, vi } from 'vitest';
import { READ_EVERY_MS } from './serverNow.svelte';
import { momentIn, readAt } from './serverMoment';

const AT = 1_762_520_004_200;

/**
 * The device's timers, which move only when the test moves the time on, and the server's clock as
 * the room estimates it, which moves with them, or by itself as a new estimate moves it.
 */
function fakeTime(start: number) {
	let device = 0;
	let offset: number | null = start;
	let last = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { at: device + ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	const now = (): number | null => (offset === null ? null : device + offset);
	return {
		timers,
		clock: { now },
		/** Whether the server's clock, as it reads now, has reached the moment. */
		reached: (): boolean => {
			const time = now();
			return time !== null && time >= AT;
		},
		/** The device's time goes on by `ms`, and the timers due by then run. */
		advance(ms: number) {
			device += ms;
			for (const [id, timer] of [...due]) {
				if (timer.at > device) continue;
				due.delete(id);
				timer.run();
			}
		},
		/** A new estimate moves the server's clock by `ms`, forward or back. */
		move(ms: number) {
			offset = (offset ?? 0) + ms;
		},
		forget() {
			offset = null;
		},
		know(at: number) {
			offset = at - device;
		},
		waiting: () => due.size,
	};
}

describe('momentIn', () => {
	it('waits until a little past the moment, so that a read then finds it reached', () => {
		const wait = momentIn(AT, AT - 3_000);
		expect(wait).toBeGreaterThanOrEqual(3_000);
		expect(wait).toBeLessThan(3_000 + READ_EVERY_MS);
		expect(AT - 3_000 + (wait ?? 0)).toBeGreaterThanOrEqual(AT);
	});

	it('waits for nothing once the moment has come', () => {
		expect(momentIn(AT, AT)).toBeNull();
		expect(momentIn(AT, AT + 5_000)).toBeNull();
	});

	it('looks again a countdown’s read away before the server’s clock is known', () => {
		expect(momentIn(AT, null)).toBe(READ_EVERY_MS);
	});
});

describe('readAt', () => {
	function setUp(start = AT - 3_000) {
		const time = fakeTime(start);
		const read = vi.fn();
		const stop = readAt(time.clock, AT, read, time.timers);
		return { ...time, read, stop };
	}

	it('reads the clock again as the moment comes, rather than at the countdown’s next read', () => {
		const { advance, read, reached } = setUp();
		advance(2_999);
		expect(read).not.toHaveBeenCalled();
		advance(momentIn(AT, AT - 1) ?? 0);
		expect(read).toHaveBeenCalledTimes(1);
		expect(reached()).toBe(true);
	});

	it('aims again where the clock, moved back, still says the moment hasn’t come', () => {
		const { advance, read, move, reached, waiting } = setUp();
		move(-2_000);
		advance(3_100);
		expect(read).toHaveBeenCalledTimes(1);
		expect(reached()).toBe(false);
		expect(waiting()).toBe(1);
		advance(2_000);
		expect(read).toHaveBeenCalledTimes(2);
		expect(reached()).toBe(true);
		expect(waiting()).toBe(0);
	});

	it('aims again each time the clock moved back, until it says the moment has come', () => {
		const { advance, read, move, reached, waiting } = setUp();
		move(-1_000);
		advance(3_100);
		expect(read).toHaveBeenCalledTimes(1);
		move(-500);
		advance(1_000);
		expect(read).toHaveBeenCalledTimes(2);
		expect(reached()).toBe(false);
		advance(500);
		expect(read).toHaveBeenCalledTimes(3);
		expect(reached()).toBe(true);
		expect(waiting()).toBe(0);
	});

	it('lets a clock moved forward have the moment at once, and its aim then finds it reached', () => {
		const { advance, read, move, reached, waiting } = setUp();
		move(5_000);
		expect(reached()).toBe(true);
		advance(3_100);
		expect(read).toHaveBeenCalledTimes(1);
		expect(waiting()).toBe(0);
	});

	it('reads at the moment where the clock moved back, then forward past it, before its aim', () => {
		const { advance, read, move, reached, waiting } = setUp();
		move(-2_000);
		advance(3_100);
		expect(read).toHaveBeenCalledTimes(1);
		move(4_000);
		expect(reached()).toBe(true);
		advance(2_000);
		expect(read).toHaveBeenCalledTimes(2);
		expect(waiting()).toBe(0);
	});

	it('is done once a read found the moment reached, even if the clock goes back after it', () => {
		const { advance, read, move, waiting } = setUp();
		advance(3_100);
		expect(read).toHaveBeenCalledTimes(1);
		move(-3_000);
		advance(5_000);
		expect(read).toHaveBeenCalledTimes(1);
		expect(waiting()).toBe(0);
	});

	it('aims at nothing once the moment has come', () => {
		const { read, waiting } = setUp(AT + 1_000);
		expect(waiting()).toBe(0);
		expect(read).not.toHaveBeenCalled();
	});

	it('looks again until the server’s clock is known, then aims at the moment', () => {
		const time = fakeTime(AT - 3_000);
		time.forget();
		const read = vi.fn();
		readAt(time.clock, AT, read, time.timers);
		time.advance(READ_EVERY_MS);
		expect(read).toHaveBeenCalledTimes(1);
		time.know(AT - 1_000);
		time.advance(READ_EVERY_MS);
		expect(read).toHaveBeenCalledTimes(2);
		time.advance(1_000 + READ_EVERY_MS);
		expect(read).toHaveBeenCalledTimes(3);
		expect(time.waiting()).toBe(0);
	});

	it('stops aiming as what waits on the moment goes', () => {
		const { advance, read, stop, waiting } = setUp();
		stop();
		expect(waiting()).toBe(0);
		advance(10_000);
		expect(read).not.toHaveBeenCalled();
	});

	it('stops aiming as it goes between two aims, where the clock moved back', () => {
		const { advance, read, move, stop, waiting } = setUp();
		move(-2_000);
		advance(3_100);
		expect(read).toHaveBeenCalledTimes(1);
		stop();
		expect(waiting()).toBe(0);
		advance(5_000);
		expect(read).toHaveBeenCalledTimes(1);
	});
});
