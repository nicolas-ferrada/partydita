import { describe, expect, it } from 'vitest';
import { BEAT_LATE_MS } from './beat';
import { momentAt, playStartOf } from './block';
import { fingerDown, followOrder, TAP_AT, TAP_DOWN } from './order';
import { MICROGAMES, msOf, schedule, type MicrogameId } from './sim';

const START = 50_000;

/** When a follower heard a tap through a block of `list` at `speed`, a millisecond at a time. */
function heardThrough(list: readonly MicrogameId[], speed: number) {
	const slots = schedule(list, 1, speed);
	const view = { block: 1, startsAt: START, speed };
	const heard: number[] = [];
	let now = START - 100;
	const at = followOrder(() => heard.push(now));
	const end = START + msOf(slots[slots.length - 1]?.end ?? 0);
	for (; now < end; now += 1) {
		const moment = momentAt(slots, START, now);
		at({ view, moment, slot: 'i' in moment ? (slots[moment.i] ?? null) : null }, now);
	}
	return { slots, heard };
}

describe('the order’s finger', () => {
	it('taps once, up again well before the play', () => {
		const looks = Array.from({ length: 101 }, (_, k) => fingerDown(k / 100, false));
		expect(looks.filter((down, k) => down && !(looks[k - 1] ?? false))).toHaveLength(1);
		expect(fingerDown(TAP_AT - 0.01, false)).toBe(false);
		expect(fingerDown(TAP_AT, false)).toBe(true);
		expect(fingerDown(TAP_AT + TAP_DOWN, false)).toBe(false);
		expect(TAP_AT + TAP_DOWN).toBeLessThan(0.75);
	});

	it('keeps still with less motion asked for', () => {
		for (let k = 0; k <= 100; k += 1) expect(fingerDown(k / 100, true)).toBe(false);
	});
});

describe('followOrder', () => {
	it('plays one tap in every microgame’s order, as its finger comes down', () => {
		for (const speed of [10, 11, 14]) {
			const { slots, heard } = heardThrough(MICROGAMES, speed);
			const expected = slots.map((slot) => {
				const start = START + msOf(slot.at);
				return Math.ceil(start + TAP_AT * (playStartOf(slot, START) - start));
			});
			expect(heard, String(speed)).toEqual(expected);
		}
	});

	it('lets a tap a frame finds too late go, and plays one on time once', () => {
		const [slot] = schedule(['carril'], 1, 10);
		if (slot === undefined) throw new Error('A block of one.');
		const tapAt = START + TAP_AT * (playStartOf(slot, START) - START);
		const framesAt = (...times: number[]): number => {
			let taps = 0;
			const at = followOrder(() => void (taps += 1));
			const view = { block: 1, startsAt: START, speed: 10 };
			for (const now of times) at({ view, moment: momentAt([slot], START, now), slot }, now);
			return taps;
		};
		expect(framesAt(tapAt - 5, tapAt + 5, tapAt + 20)).toBe(1);
		expect(framesAt(tapAt + BEAT_LATE_MS + 1, tapAt + BEAT_LATE_MS + 20)).toBe(0);
		// Nothing once the play starts.
		expect(framesAt(playStartOf(slot, START) + 10)).toBe(0);
	});
});
