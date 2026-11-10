import type { Timers } from '@partydita/core';
import { describe, expect, it, vi } from 'vitest';
import { createTipShow, type TipLook } from './tipShow';

/** Timers that move only when the test moves the time on. */
function fakeTime() {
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
			now += ms;
			for (const [id, timer] of [...due]) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
		pending: () => due.size,
	};
}

const HIDDEN: TipLook = { room: false, visible: false };
const SHOWN: TipLook = { room: true, visible: true };
const FADED: TipLook = { room: true, visible: false };

function setUp(hold: number | undefined, { seen = false, onStream = false } = {}) {
	const time = fakeTime();
	let look = HIDDEN;
	const take = vi.fn(() => !seen);
	const tip = createTipShow({
		hold: () => hold,
		take,
		timers: time.timers,
		show: (now) => void (look = now),
		onStream: () => onStream,
	});
	return { ...time, tip, take, look: () => look };
}

const MOMENT = { when: true, done: false };

describe('createTipShow', () => {
	it('shows the first time its moment comes, where the device never showed it', () => {
		const { tip, take, look } = setUp(7_000);
		expect(look()).toEqual(HIDDEN);
		tip.see(MOMENT);
		expect(look()).toEqual(SHOWN);
		expect(take).toHaveBeenCalledOnce();
	});

	it('never shows where the device showed it already, and asks only once', () => {
		const { tip, take, look } = setUp(7_000, { seen: true });
		tip.see(MOMENT);
		tip.see({ when: false, done: false });
		tip.see(MOMENT);
		expect(look()).toEqual(HIDDEN);
		expect(take).toHaveBeenCalledOnce();
	});

	it('waits to show while the player did it already', () => {
		const { tip, take, look } = setUp(7_000);
		tip.see({ when: true, done: true });
		expect(look()).toEqual(HIDDEN);
		expect(take).not.toHaveBeenCalled();
	});

	it('fades after its time, keeping its room until its moment passes', () => {
		const { tip, advance, look } = setUp(7_000);
		tip.see(MOMENT);
		advance(6_999);
		expect(look()).toEqual(SHOWN);
		advance(1);
		expect(look()).toEqual(FADED);
		tip.see({ when: false, done: false });
		expect(look()).toEqual(HIDDEN);
	});

	it('with no time, stays while its moment lasts, however long', () => {
		const { tip, advance, look, pending } = setUp(undefined);
		tip.see(MOMENT);
		expect(pending()).toBe(0);
		advance(60 * 60_000);
		tip.see(MOMENT);
		expect(look()).toEqual(SHOWN);
		tip.see({ when: false, done: false });
		expect(look()).toEqual(HIDDEN);
	});

	it('with no time, fades once the player does it, its room staying until its moment passes', () => {
		const { tip, look } = setUp(undefined);
		tip.see(MOMENT);
		tip.see({ when: true, done: true });
		expect(look()).toEqual(FADED);
		tip.see({ when: false, done: true });
		expect(look()).toEqual(HIDDEN);
	});

	it('with no time, fades with a tap on it, its room staying', () => {
		const { tip, look } = setUp(undefined);
		tip.see(MOMENT);
		tip.fade();
		expect(look()).toEqual(FADED);
		tip.see(MOMENT);
		expect(look()).toEqual(FADED);
	});

	it('fades with a tap before its time, which then does nothing more', () => {
		const { tip, advance, look, pending } = setUp(7_000);
		tip.see(MOMENT);
		tip.fade();
		expect(look()).toEqual(FADED);
		expect(pending()).toBe(0);
		advance(7_000);
		expect(look()).toEqual(FADED);
	});

	it('shows once on its screen, even as its moment comes again', () => {
		const { tip, take, look } = setUp(undefined);
		tip.see(MOMENT);
		tip.see({ when: false, done: false });
		tip.see(MOMENT);
		expect(look()).toEqual(HIDDEN);
		expect(take).toHaveBeenCalledOnce();
	});

	it('never shows on a stream page, nor takes the tip, so that the device never counts it as seen', () => {
		const { tip, take, look, pending } = setUp(7_000, { onStream: true });
		tip.see(MOMENT);
		tip.see({ when: false, done: false });
		tip.see(MOMENT);
		tip.see({ when: true, done: true });
		expect(look()).toEqual(HIDDEN);
		expect(take).not.toHaveBeenCalled();
		expect(pending()).toBe(0);
	});

	it('stops its time as it goes with its screen', () => {
		const { tip, look, pending } = setUp(7_000);
		tip.see(MOMENT);
		tip.stop();
		expect(pending()).toBe(0);
		expect(look()).toEqual(SHOWN);
	});
});
