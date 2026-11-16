import { describe, expect, it } from 'vitest';
import { slung, slungAt, wound } from './strings';

const a = { x: 0, y: 3, z: 0 };
const b = { x: 4, y: 3, z: 0 };

describe('slung', () => {
	it('hangs from both ends, lowest at its middle by the sag', () => {
		expect(slungAt(a, b, 0.4, 0)).toEqual(a);
		expect(slungAt(a, b, 0.4, 1)).toEqual(b);
		expect(slungAt(a, b, 0.4, 0.5)).toEqual({ x: 2, y: 2.6, z: 0 });
	});

	it('spaces its bulbs evenly between the ends, none on an end', () => {
		const { bulbs, wire } = slung(a, b, 0.4, 0.5);
		expect(bulbs).toHaveLength(8);
		expect(bulbs[0]?.x).toBeCloseTo(0.25);
		expect(bulbs[7]?.x).toBeCloseTo(3.75);
		for (const bulb of bulbs) expect(bulb.y).toBeLessThan(3);
		expect(wire[0]).toEqual(a);
		expect(wire.at(-1)).toEqual(b);
	});

	it('takes one bulb at least, however short', () => {
		expect(slung(a, { x: 0.1, y: 3, z: 0 }, 0, 1).bulbs).toHaveLength(1);
	});
});

describe('wound', () => {
	const pole = { x: 1, z: -2, low: 0.5, high: 3.5, foot: 0.3, top: 0.3 };

	it('winds round the upright at its radius, from its foot to its top', () => {
		const { wire, bulbs } = wound(pole, 3, 0.25);
		expect(wire[0]).toEqual({ x: 1.3, y: 0.5, z: -2 });
		expect(wire.at(-1)?.y).toBeCloseTo(3.5);
		for (const p of [...wire, ...bulbs]) {
			expect(Math.hypot(p.x - 1, p.z + 2)).toBeCloseTo(0.3);
			expect(p.y).toBeGreaterThanOrEqual(0.5);
			expect(p.y).toBeLessThanOrEqual(3.5);
		}
		// About 6.4 m of string, round three turns and up.
		expect(bulbs.length).toBeGreaterThanOrEqual(24);
		expect(bulbs.length).toBeLessThanOrEqual(27);
	});

	it('narrows toward its top, as round a tree', () => {
		const { bulbs } = wound({ ...pole, foot: 0.8, top: 0.2 }, 2, 0.3);
		const radius = (i: number): number =>
			Math.hypot((bulbs[i]?.x ?? 0) - 1, (bulbs[i]?.z ?? 0) + 2);
		expect(radius(0)).toBeGreaterThan(radius(bulbs.length - 1));
	});
});
