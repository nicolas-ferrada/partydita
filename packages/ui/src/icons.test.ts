// The chrome's icons: each one paths that a browser draws, inside the 24-unit square, and the
// shapes Lucide writes as circles and rectangles drawn as paths that close where they started.
import { describe, expect, it } from 'vitest';
import { ICONS } from './icons';

/** The numbers a path's commands move by or to, with each command's letter. */
const commands = (d: string) => [...d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)];

describe('ICONS', () => {
	it('draws each icon in paths that start by moving to a point', () => {
		for (const [name, paths] of Object.entries(ICONS)) {
			expect(paths.length, name).toBeGreaterThan(0);
			for (const d of paths) expect(d, name).toMatch(/^[Mm]\s*-?[\d.]/);
		}
	});

	it('keeps every absolute point inside the 24-unit square', () => {
		for (const [name, paths] of Object.entries(ICONS)) {
			for (const d of paths) {
				for (const [, letter, args] of commands(d)) {
					if (letter !== 'M' && letter !== 'L') continue;
					const numbers = (args ?? '').match(/-?[\d.]+/g)?.map(Number) ?? [];
					for (const n of numbers) expect(n, `${name}: ${d}`).toBeGreaterThanOrEqual(0);
					for (const n of numbers) expect(n, `${name}: ${d}`).toBeLessThanOrEqual(24);
				}
			}
		}
	});

	it('draws a circle as two half turns from its left edge', () => {
		expect(ICONS.clock[0]).toBe('M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0');
	});

	it('draws a rounded rectangle clockwise from its top edge, closed', () => {
		expect(ICONS.dice[0]).toBe(
			'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2z',
		);
	});
});
