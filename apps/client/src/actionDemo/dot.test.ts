import { describe, expect, it } from 'vitest';
import { dotAfter } from './dot';

/** The dot's growth after `steps` steps from `growth`, held or not. */
function after(steps: number, growth: number, held: boolean): number {
	let now = growth;
	for (let step = 0; step < steps; step += 1) now = dotAfter(now, held);
	return now;
}

describe('dotAfter', () => {
	it('grows to its whole size in a second held, and no further', () => {
		expect(after(30, 0, true)).toBeCloseTo(0.5);
		expect(after(60, 0, true)).toBeCloseTo(1);
		expect(after(90, 0, true)).toBe(1);
	});

	it('shrinks back to nothing in a third of a second once let go, and no further', () => {
		expect(after(10, 1, false)).toBeCloseTo(0.5);
		expect(after(20, 1, false)).toBeCloseTo(0);
		expect(after(30, 1, false)).toBe(0);
	});
});
