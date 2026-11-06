import { describe, expect, it } from 'vitest';
import { firstInDirection, nearestInDirection, type Rect } from './spatial';

/** A box from its top left corner and its size. */
function box(left: number, top: number, width = 100, height = 40): Rect {
	return { left, top, right: left + width, bottom: top + height };
}

describe('nearestInDirection', () => {
	// Three buttons in a row, 10px apart.
	const row = [box(0, 0), box(110, 0), box(220, 0)];

	it('moves to the next control along a row, both ways', () => {
		expect(nearestInDirection(row[0]!, row, 'right')).toBe(1);
		expect(nearestInDirection(row[1]!, row, 'right')).toBe(2);
		expect(nearestInDirection(row[2]!, row, 'left')).toBe(1);
		expect(nearestInDirection(row[1]!, row, 'left')).toBe(0);
	});

	it('finds nothing past the last control in a direction', () => {
		expect(nearestInDirection(row[2]!, row, 'right')).toBeUndefined();
		expect(nearestInDirection(row[0]!, row, 'left')).toBeUndefined();
		expect(nearestInDirection(row[1]!, row, 'up')).toBeUndefined();
		expect(nearestInDirection(row[1]!, row, 'down')).toBeUndefined();
	});

	it('finds nothing among no candidates', () => {
		expect(nearestInDirection(box(0, 0), [], 'down')).toBeUndefined();
	});

	it('moves between rows, to the control in the same column', () => {
		const grid = [box(0, 0), box(110, 0), box(0, 50), box(110, 50)];
		expect(nearestInDirection(grid[1]!, grid, 'down')).toBe(3);
		expect(nearestInDirection(grid[2]!, grid, 'up')).toBe(0);
	});

	it('moves up from a wide control to the one above its middle', () => {
		const wide = box(0, 50, 320);
		expect(nearestInDirection(wide, row, 'up')).toBe(1);
	});

	it('prefers a farther control in line to a nearer one off to the side', () => {
		const back = box(0, 0, 80);
		const content = box(100, 60, 200);
		const settings = box(900, 0, 80);
		expect(nearestInDirection(back, [content, settings], 'right')).toBe(1);
	});

	it('falls back to a control off to the side when none is in line', () => {
		const current = box(0, 0);
		const farBelow = box(105, 300);
		const nearlyLevel = box(120, 50);
		expect(nearestInDirection(current, [farBelow, nearlyLevel], 'right')).toBe(1);
	});

	it('skips a control that overlaps the current one along the direction', () => {
		const current = box(0, 0);
		const overlapping = box(50, 0);
		const beyond = box(200, 0);
		expect(nearestInDirection(current, [overlapping, beyond], 'right')).toBe(1);
	});

	it('takes a neighbor that overlaps it by a fraction of a pixel', () => {
		expect(nearestInDirection(box(0, 0), [box(99.5, 0)], 'right')).toBe(0);
	});

	it('breaks a tie with the first candidate', () => {
		const middle = box(110, 0);
		const above = [box(55, -50), box(165, -50)];
		expect(nearestInDirection(middle, above, 'up')).toBe(0);
	});
});

describe('firstInDirection', () => {
	const viewport = { left: 0, top: 0, right: 800, bottom: 600 };
	const top = box(350, 20);
	const bottom = box(350, 540);
	const leftmost = box(20, 280);
	const controls = [top, bottom, leftmost];

	it('lands on the control nearest the edge opposite the direction', () => {
		expect(firstInDirection(viewport, controls, 'down')).toBe(0);
		expect(firstInDirection(viewport, controls, 'up')).toBe(1);
		expect(firstInDirection(viewport, controls, 'right')).toBe(2);
	});

	it('breaks a tie with the control nearest the edge’s middle, then the first', () => {
		// Two in a row, one closer to the middle: the language switch's buttons, say.
		const row = [box(290, 280), box(400, 280)];
		expect(firstInDirection(viewport, row, 'down')).toBe(1);
		// The top and bottom controls are as far from the right edge and its middle.
		expect(firstInDirection(viewport, controls, 'left')).toBe(0);
	});

	it('treats controls a fraction of a pixel apart as level', () => {
		const row = [box(100, 279.5), box(360, 280)];
		expect(firstInDirection(viewport, row, 'down')).toBe(1);
	});

	it('skips a control past the edge it enters from', () => {
		const above = box(350, -100);
		expect(firstInDirection(viewport, [above, bottom], 'down')).toBe(1);
	});

	it('finds nothing among no candidates', () => {
		expect(firstInDirection(viewport, [], 'down')).toBeUndefined();
	});
});
