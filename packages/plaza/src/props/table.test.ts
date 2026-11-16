import { describe, expect, it } from 'vitest';
import { roundOf } from '../dressing/dressing';
import { onTable, TABLE } from '../layout';
import { horseshoe } from './table';

describe('horseshoe', () => {
	it('runs round the whole curve, with both arms, by default', () => {
		const whole = horseshoe(0);
		expect(horseshoe(0, -TABLE.sweep, TABLE.sweep)).toEqual(whole);
		const ends = whole.filter(([, z]) => z === TABLE.centre.z + TABLE.arm);
		expect(ends).toHaveLength(4);
	});

	it('takes a part of the curve, with the arm at the end it reaches, and none at the other', () => {
		const right = horseshoe(0, 0, TABLE.sweep);
		const [first] = right;
		const outer = onTable({ round: 0, out: TABLE.half });
		expect(first?.[0]).toBeCloseTo(outer.x);
		expect(first?.[1]).toBeCloseTo(outer.z);
		expect(right.filter(([, z]) => z === TABLE.centre.z + TABLE.arm)).toHaveLength(2);
		expect(right.every(([x]) => x >= TABLE.centre.x - 1e-9)).toBe(true);
		const middle = horseshoe(0, -10, 10);
		expect(middle.filter(([, z]) => z === TABLE.centre.z + TABLE.arm)).toHaveLength(0);
		for (const [x, z] of middle) expect(Math.abs(roundOf({ x, z }))).toBeLessThan(10.001);
	});

	it('grows or shrinks by `d` all round', () => {
		const inset = horseshoe(-0.06);
		for (const [x, z] of inset) {
			const r = Math.hypot(x - TABLE.centre.x, z - TABLE.centre.z);
			if (z < TABLE.centre.z) {
				expect(r).toBeGreaterThan(TABLE.radius - TABLE.half + 0.059);
				expect(r).toBeLessThan(TABLE.radius + TABLE.half - 0.059);
			}
		}
	});
});
