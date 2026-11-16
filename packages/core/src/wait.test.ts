import { describe, expect, it } from 'vitest';
import type { Timers } from './timers';
import { createWait, type WaitLook } from './wait';

const DELAY = 180;
const LEAST = 300;

/** A clock that only moves when told, firing the timers it passes on the way, in their order. */
function fakeClock(): Timers & { now(): number; pass(ms: number): void; readonly pending: number } {
	let time = 0;
	let next = 1;
	const timers = new Map<number, { at: number; run: () => void }>();
	return {
		now: () => time,
		setTimeout(run, ms) {
			const id = next++;
			timers.set(id, { at: time + ms, run });
			return id;
		},
		clearTimeout(id) {
			timers.delete(id);
		},
		pass(ms) {
			const end = time + ms;
			for (;;) {
				const due = [...timers.entries()]
					.filter(([, timer]) => timer.at <= end)
					.sort(([a, x], [b, y]) => x.at - y.at || a - b)[0];
				if (!due) break;
				const [id, timer] = due;
				timers.delete(id);
				time = timer.at;
				timer.run();
			}
			time = end;
		},
		get pending() {
			return timers.size;
		},
	};
}

function waitOn(waiting: boolean, shown = false) {
	const clock = fakeClock();
	const looks: WaitLook[] = [];
	const wait = createWait({
		delay: DELAY,
		least: LEAST,
		timers: clock,
		now: clock.now,
		waiting,
		shown,
		onLook: (look) => looks.push(look),
	});
	return { clock, looks, wait };
}

describe('a wait', () => {
	it('shows nothing at all where it ends before the delay', () => {
		const { clock, looks, wait } = waitOn(true);
		expect(wait.look).toBe('unseen');
		clock.pass(DELAY - 1);
		wait.set(false);
		expect(wait.look).toBe('over');
		clock.pass(10_000);
		expect(looks).toEqual(['over']);
		expect(clock.pending).toBe(0);
	});

	it('shows the shape once it lasts past the delay', () => {
		const { clock, wait } = waitOn(true);
		clock.pass(DELAY - 1);
		expect(wait.look).toBe('unseen');
		clock.pass(1);
		expect(wait.look).toBe('shape');
	});

	it('keeps a shape that showed for its least, even once the wait is over', () => {
		const { clock, looks, wait } = waitOn(true);
		clock.pass(DELAY + 50);
		wait.set(false);
		expect(wait.look).toBe('shape');
		clock.pass(LEAST - 50 - 1);
		expect(wait.look).toBe('shape');
		clock.pass(1);
		expect(wait.look).toBe('over');
		expect(looks).toEqual(['shape', 'over']);
	});

	it('ends a shape that has stayed its least as the wait ends', () => {
		const { clock, wait } = waitOn(true);
		clock.pass(DELAY + LEAST + 500);
		wait.set(false);
		expect(wait.look).toBe('over');
		expect(clock.pending).toBe(0);
	});

	it("keeps the shape where the wait starts again while it stays, and doesn't end it then", () => {
		const { clock, looks, wait } = waitOn(true);
		clock.pass(DELAY);
		wait.set(false);
		clock.pass(100);
		wait.set(true);
		clock.pass(10_000);
		expect(wait.look).toBe('shape');
		wait.set(false);
		expect(looks).toEqual(['shape', 'over']);
	});

	it('starts unseen again for a new wait after one is over', () => {
		const { clock, looks, wait } = waitOn(false);
		expect(wait.look).toBe('over');
		wait.set(true);
		expect(wait.look).toBe('unseen');
		clock.pass(DELAY);
		expect(looks).toEqual(['unseen', 'shape']);
	});

	it('shows a shape that showed already at once, and ends it as soon as the wait does', () => {
		const { clock, looks, wait } = waitOn(true, true);
		expect(wait.look).toBe('shape');
		clock.pass(10);
		wait.set(false);
		expect(wait.look).toBe('over');
		expect(looks).toEqual(['over']);
	});

	it('is over at once where nothing waits, whether a shape showed or not', () => {
		expect(waitOn(false).wait.look).toBe('over');
		expect(waitOn(false, true).wait.look).toBe('over');
	});

	it('changes no more once stopped', () => {
		const { clock, looks, wait } = waitOn(true);
		wait.stop();
		clock.pass(10_000);
		wait.set(false);
		expect(looks).toEqual([]);
		expect(clock.pending).toBe(0);
	});

	it('says nothing for a wait set to what it already is', () => {
		const { looks, wait } = waitOn(true);
		wait.set(true);
		expect(looks).toEqual([]);
	});
});
