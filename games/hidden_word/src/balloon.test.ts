import { describe, expect, it } from 'vitest';
import {
	balloonColor,
	balloonShape,
	BURST,
	inflationOf,
	LIMP_STRING_TOP,
	MISS_RED,
	stringPath,
} from './balloon';

describe('the balloon', () => {
	it('inflates with each mistake, full one before it pops', () => {
		expect(inflationOf(0, 9)).toBe(0);
		expect(inflationOf(4, 9)).toBe(0.5);
		expect(inflationOf(8, 9)).toBe(1);
		expect(inflationOf(9, 9)).toBe(1);
		expect(inflationOf(1, 1)).toBe(1);
	});

	it('turns from sky blue to the mistakes’ red as it inflates', () => {
		expect(balloonColor(0)).toBe('rgb(76 201 240)');
		expect(balloonColor(1)).toBe('rgb(255 77 109)');
		expect(balloonColor(0.5)).toBe('rgb(166 139 175)');
		// Past full, as it overshoots, it stays red.
		expect(balloonColor(1.1)).toBe(balloonColor(1));
		expect(MISS_RED).toBe('#FF4D6D');
	});

	it('grows its body around its middle, the knot and the string under it', () => {
		const empty = balloonShape(0);
		expect(empty.rx).toBe(14);
		expect(empty.ry).toBeCloseTo(16.1);
		expect(empty.knot).toBeCloseTo(54.5);
		const full = balloonShape(1);
		expect(full.rx).toBe(34);
		expect(full.ry).toBeCloseTo(39.1);
		expect(full.knot).toBeCloseTo(77.5);
	});
});

describe('the balloon popped', () => {
	it('bursts in ten rays around its middle, every other one shorter', () => {
		expect(BURST).toHaveLength(10);
		const length = ({ x1, y1, x2, y2 }: (typeof BURST)[number]) => Math.hypot(x2 - x1, y2 - y1);
		expect(length(BURST[0] as (typeof BURST)[number])).toBeCloseTo(16);
		expect(length(BURST[1] as (typeof BURST)[number])).toBeCloseTo(8);
		expect(BURST[0]).toMatchObject({ x1: 50, x2: 66 });
	});

	it('hangs its string from under where it was, to the box’s foot', () => {
		expect(stringPath(LIMP_STRING_TOP)).toBe('M36 59.52 Q44 77.76 36 96');
	});
});
