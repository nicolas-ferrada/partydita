import { describe, expect, it } from 'vitest';
import {
	COUNT_MS,
	countAt,
	easeOutCubic,
	popGrowth,
	roomToPop,
	SHAKE_MS,
	shakeAt,
	shakeFrames,
} from './motion';

describe('roomToPop', () => {
	it('is what a beat grows on each side, so that at its peak it fills its place', () => {
		for (const to of [1.1, 1.12, 1.15, 1.25, 2]) {
			expect((1 - 2 * roomToPop(to)) * to, String(to)).toBeCloseTo(1, 12);
		}
	});

	it('is none for a beat that doesn’t grow', () => {
		expect(roomToPop(1)).toBe(0);
	});
});

describe('popGrowth', () => {
	it('is what a beat grows over and under what it holds, so that at its peak it never goes past the room kept for it', () => {
		// Rate's highlights as a browser lays them out, one line to four, and a card twice as big.
		for (const to of [1.1, 1.12, 1.15, 1.25, 2]) {
			for (const height of [0, 34, 89.2, 100, 110, 130.8, 133.8, 400.4]) {
				const room = popGrowth(height, to);
				const at = `${to} × ${height}`;
				expect(Number.isInteger(room), at).toBe(true);
				// Its peak within its own height and the room over and under it, to a float's error.
				expect(height * to, at).toBeLessThanOrEqual(height + 2 * room + 1e-9);
				// Never a whole pixel more than it grows.
				expect(room - (height * (to - 1)) / 2, at).toBeLessThan(1);
			}
		}
	});

	it('takes what it grows to a whole pixel as it is, though the sum floats a hair over', () => {
		expect(popGrowth(100, 1.1)).toBe(5);
		expect(popGrowth(89.2, 1.1)).toBe(5);
		expect(popGrowth(130.8, 1.1)).toBe(7);
	});

	it('is none for a beat that doesn’t grow, or for nothing to grow', () => {
		expect(popGrowth(120, 1)).toBe(0);
		expect(popGrowth(0, 1.1)).toBe(0);
	});
});

describe('shakeAt', () => {
	/** Where the shake is at each of many moments, from its start to its end. */
	const path = Array.from({ length: 1201 }, (_, i) => shakeAt(i / 1200));

	it('starts and ends in place, never more than 8 px away', () => {
		expect(shakeAt(0)).toBe(0);
		expect(shakeAt(1)).toBeCloseTo(0, 10);
		for (const x of path) expect(Math.abs(x)).toBeLessThanOrEqual(8);
	});

	it('swings three times each way, first to the right, each swing smaller than the one before', () => {
		// Each swing's farthest point, one side, then the other.
		const swings: number[] = [];
		let side = 0;
		for (const x of path) {
			const now = Math.sign(Math.round(x * 1e6));
			if (now === 0) continue;
			if (now !== side) swings.push(0);
			side = now;
			const last = swings.length - 1;
			swings[last] = Math.max(swings[last] ?? 0, Math.abs(x));
		}
		expect(swings).toHaveLength(6);
		expect(path.find((x) => Math.abs(x) > 1e-6)).toBeGreaterThan(0);
		for (let i = 1; i < swings.length; i += 1) {
			expect(swings[i]).toBeLessThan(swings[i - 1] ?? 0);
		}
	});
});

describe('shakeFrames', () => {
	it('follows the shake from in place to in place, a frame or less apart', () => {
		const frames = shakeFrames();
		expect(frames[0]).toEqual({ transform: 'translateX(0px)' });
		expect(frames.at(-1)).toEqual({ transform: 'translateX(0px)' });
		expect(SHAKE_MS / (frames.length - 1)).toBeLessThanOrEqual(1000 / 60);
		frames.forEach((frame, i) => {
			const x = Number(/translateX\((.+)px\)/.exec(frame.transform)?.[1]);
			expect(x).toBeCloseTo(shakeAt(i / (frames.length - 1)), 2);
		});
	});
});

describe('countAt', () => {
	it('counts from one total to the next, fast at first, in whole numbers', () => {
		expect(countAt(2, 5, 0)).toBe(2);
		expect(countAt(2, 5, COUNT_MS / 2)).toBe(Math.round(2 + 3 * easeOutCubic(0.5)));
		expect(countAt(2, 5, COUNT_MS)).toBe(5);
		expect(countAt(2, 5, COUNT_MS * 3)).toBe(5);
	});

	it('counts down as well, and stays on a total that doesn’t change', () => {
		expect(countAt(5, 2, COUNT_MS)).toBe(2);
		expect(countAt(4, 4, COUNT_MS / 3)).toBe(4);
	});
});

describe('easeOutCubic', () => {
	it('goes from 0 to 1, past half by the middle, and holds outside', () => {
		expect(easeOutCubic(0)).toBe(0);
		expect(easeOutCubic(1)).toBe(1);
		expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
		expect(easeOutCubic(-1)).toBe(0);
		expect(easeOutCubic(2)).toBe(1);
	});
});
