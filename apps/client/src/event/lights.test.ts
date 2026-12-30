// A string of lights: its bulbs hang from its wire, within the depth of its arcs, and no end of it shows.
import { describe, expect, it } from 'vitest';
import { LIGHT_COLORS, lights } from './lights';

describe('a string of lights', () => {
	const { wire, bulbs } = lights(1000, [60, 40], 5);

	it('goes past both of the page’s sides, in as many arcs as asked', () => {
		const arcs = wire.split('M').filter(Boolean);
		expect(arcs).toHaveLength(2);
		expect(parseFloat(arcs[0] ?? '')).toBeLessThan(0);
		expect(Number(wire.trim().split(' ').slice(-2)[0])).toBeGreaterThan(1000);
	});

	it('hangs its bulbs along each arc, the middle one the lowest, as deep as the arc', () => {
		expect(bulbs).toHaveLength(10);
		const [first, second] = [bulbs.slice(0, 5), bulbs.slice(5)].map((arc) => arc.map(({ y }) => y));
		expect(first?.[2]).toBe(60);
		expect(second?.[2]).toBe(40);
		for (const arc of [first, second]) expect(Math.max(...(arc ?? []))).toBe(arc?.[2]);
		expect(bulbs.map(({ x }) => x)).toEqual(bulbs.map(({ x }) => x).sort((a, b) => a - b));
	});

	it('goes through every color, no two beside each other alike', () => {
		expect(new Set(bulbs.map(({ color }) => color)).size).toBe(LIGHT_COLORS);
		for (const [i, { color }] of bulbs.entries()) expect(color).not.toBe(bulbs[i + 1]?.color);
	});
});
