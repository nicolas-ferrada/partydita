import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { applyShot } from '../shot';
import { TABLES } from '../tables';
import { seatsFromLeft, STRIP_ASPECT } from './strip';

describe('seatsFromLeft', () => {
	it.each(TABLES)('lists the seats of $id as its strip shows them, from left to right', (table) => {
		const camera = new PerspectiveCamera();
		applyShot(camera, table.strip, STRIP_ASPECT);
		// Where each seat's sitter shows across the strip, from -1 at its left to 1 at its right.
		const across = table.seats.map(
			(seat) => new Vector3(seat.x, seat.height + 0.6, seat.z).project(camera).x,
		);
		const order = seatsFromLeft(table);
		expect([...order].sort((a, b) => a - b)).toEqual(table.seats.map((_, place) => place));
		const shown = order.map((place) => across[place] ?? Number.NaN);
		expect(shown).toEqual([...shown].sort((a, b) => a - b));
	});

	it('puts the best framed seat, listed first, in the middle', () => {
		for (const table of TABLES) {
			const order = seatsFromLeft(table);
			const middle = order.indexOf(0);
			expect(Math.abs(middle - (order.length - 1) / 2), table.id).toBeLessThanOrEqual(0.5);
		}
	});
});
