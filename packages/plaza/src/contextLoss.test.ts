import { describe, expect, it, vi } from 'vitest';
import { RESTORE_GRACE_MS, watchContextLoss, type Timers } from './contextLoss';

/** Timers that run only when the test moves the time on. */
function fakeTimers() {
	let now = 0;
	let last = 0;
	const due = new Map<number, { at: number; run: () => void }>();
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

/** A canvas and a page to fire the browser's events on. */
function setUp(visibility: DocumentVisibilityState = 'visible') {
	const canvas = new EventTarget();
	const page = Object.assign(new EventTarget(), { visibilityState: visibility });
	const clock = fakeTimers();
	const onLost = vi.fn();
	const stop = watchContextLoss({ canvas, document: page, timers: clock.timers }, onLost);
	return {
		clock,
		onLost,
		stop,
		lose() {
			const event = new Event('webglcontextlost', { cancelable: true });
			canvas.dispatchEvent(event);
			return event;
		},
		restore: () => canvas.dispatchEvent(new Event('webglcontextrestored')),
		show(visible: boolean) {
			page.visibilityState = visible ? 'visible' : 'hidden';
			page.dispatchEvent(new Event('visibilitychange'));
		},
	};
}

describe('watchContextLoss', () => {
	it('lets the browser restore a lost context', () => {
		const { lose } = setUp();
		expect(lose().defaultPrevented).toBe(true);
	});

	it('reports a context not restored within the grace period, once', () => {
		const { clock, onLost, lose } = setUp();
		lose();
		clock.advance(RESTORE_GRACE_MS - 1);
		expect(onLost).not.toHaveBeenCalled();
		clock.advance(1);
		expect(onLost).toHaveBeenCalledOnce();
		lose();
		clock.advance(RESTORE_GRACE_MS);
		expect(onLost).toHaveBeenCalledOnce();
	});

	it('reports nothing for a context restored in time, and watches for the next loss', () => {
		const { clock, onLost, lose, restore } = setUp();
		lose();
		clock.advance(RESTORE_GRACE_MS - 1);
		restore();
		clock.advance(RESTORE_GRACE_MS);
		expect(onLost).not.toHaveBeenCalled();
		lose();
		clock.advance(RESTORE_GRACE_MS);
		expect(onLost).toHaveBeenCalledOnce();
	});

	it('waits for a hidden page to show before the grace period starts', () => {
		const { clock, onLost, lose, show } = setUp('hidden');
		lose();
		clock.advance(RESTORE_GRACE_MS * 10);
		expect(onLost).not.toHaveBeenCalled();
		show(true);
		clock.advance(RESTORE_GRACE_MS);
		expect(onLost).toHaveBeenCalledOnce();
	});

	it('gives a page that hides and shows again the whole grace period anew', () => {
		const { clock, onLost, lose, show } = setUp();
		lose();
		clock.advance(RESTORE_GRACE_MS - 1);
		show(false);
		clock.advance(RESTORE_GRACE_MS);
		show(true);
		clock.advance(RESTORE_GRACE_MS - 1);
		expect(onLost).not.toHaveBeenCalled();
		clock.advance(1);
		expect(onLost).toHaveBeenCalledOnce();
	});

	it('reports nothing for a context restored while the page was hidden', () => {
		const { clock, onLost, lose, restore, show } = setUp();
		lose();
		show(false);
		restore();
		show(true);
		clock.advance(RESTORE_GRACE_MS);
		expect(onLost).not.toHaveBeenCalled();
	});

	it('reports nothing once stopped, and leaves no timer behind', () => {
		const { clock, onLost, lose, stop, show } = setUp();
		lose();
		stop();
		expect(clock.pending()).toBe(0);
		show(true);
		lose();
		clock.advance(RESTORE_GRACE_MS);
		expect(onLost).not.toHaveBeenCalled();
		expect(clock.pending()).toBe(0);
	});
});
