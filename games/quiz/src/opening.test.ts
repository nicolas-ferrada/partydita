import { READ_EVERY_MS, type Timers } from '@partydita/game-kit';
import { describe, expect, it, vi } from 'vitest';
import { isReading } from './header';
import { openingIn, whenOpen } from './opening';

const OPENS_AT = 1_762_520_004_200;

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
	return {
		timers,
		clock: { now: () => (offset === null ? null : device + offset) },
		/** The server's time now, as the clock reads it. */
		now: () => (offset === null ? null : device + offset),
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

describe('openingIn', () => {
	it('waits until a moment past the opening, so that a read then finds the options open', () => {
		const wait = openingIn(OPENS_AT, OPENS_AT - 3_000);
		expect(wait).toBeGreaterThanOrEqual(3_000);
		expect(wait).toBeLessThan(3_000 + READ_EVERY_MS);
		expect(isReading({ opensAt: OPENS_AT }, OPENS_AT - 3_000 + (wait ?? 0))).toBe(false);
	});

	it('waits for nothing once they’re open', () => {
		expect(openingIn(OPENS_AT, OPENS_AT)).toBeNull();
		expect(openingIn(OPENS_AT, OPENS_AT + 5_000)).toBeNull();
	});

	it('looks again a countdown’s read away before the server’s clock is known', () => {
		expect(openingIn(OPENS_AT, null)).toBe(READ_EVERY_MS);
	});
});

describe('whenOpen', () => {
	function setUp(start = OPENS_AT - 3_000) {
		const time = fakeTime(start);
		const read = vi.fn();
		const stop = whenOpen(time.clock, OPENS_AT, read, time.timers);
		return { ...time, read, stop };
	}

	it('reads the clock again as the options open, rather than at the countdown’s next read', () => {
		const { advance, read, now } = setUp();
		advance(2_999);
		expect(read).not.toHaveBeenCalled();
		advance(openingIn(OPENS_AT, OPENS_AT - 1) ?? 0);
		expect(read).toHaveBeenCalledTimes(1);
		expect(isReading({ opensAt: OPENS_AT }, now())).toBe(false);
	});

	it('aims again where the clock, moved back, still says the options are closed', () => {
		const { advance, read, move, now, waiting } = setUp();
		move(-2_000);
		advance(3_100);
		expect(read).toHaveBeenCalledTimes(1);
		expect(isReading({ opensAt: OPENS_AT }, now())).toBe(true);
		expect(waiting()).toBe(1);
		advance(2_000);
		expect(read).toHaveBeenCalledTimes(2);
		expect(isReading({ opensAt: OPENS_AT }, now())).toBe(false);
		expect(waiting()).toBe(0);
	});

	it('lets a clock moved forward open them at once, and its aim then reads them open', () => {
		const { advance, read, move, now, waiting } = setUp();
		move(5_000);
		expect(isReading({ opensAt: OPENS_AT }, now())).toBe(false);
		advance(3_100);
		expect(read).toHaveBeenCalledTimes(1);
		expect(waiting()).toBe(0);
	});

	it('aims at nothing once the options are open', () => {
		const { read, waiting } = setUp(OPENS_AT + 1_000);
		expect(waiting()).toBe(0);
		expect(read).not.toHaveBeenCalled();
	});

	it('looks again until the server’s clock is known, then aims at the opening', () => {
		const time = fakeTime(OPENS_AT - 3_000);
		time.forget();
		const read = vi.fn();
		whenOpen(time.clock, OPENS_AT, read, time.timers);
		time.advance(READ_EVERY_MS);
		expect(read).toHaveBeenCalledTimes(1);
		time.know(OPENS_AT - 1_000);
		time.advance(READ_EVERY_MS);
		expect(read).toHaveBeenCalledTimes(2);
		time.advance(1_000 + READ_EVERY_MS);
		expect(read).toHaveBeenCalledTimes(3);
		expect(time.waiting()).toBe(0);
	});

	it('stops aiming as the question goes', () => {
		const { advance, read, stop, waiting } = setUp();
		stop();
		expect(waiting()).toBe(0);
		advance(10_000);
		expect(read).not.toHaveBeenCalled();
	});
});
