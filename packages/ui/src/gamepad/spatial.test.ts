import { describe, expect, it } from 'vitest';
import { firstInDirection, nearestInDirection, type Direction, type Rect } from './spatial';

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

	// A computer's plaza at 1280x720: the gear over Play, both at the right, and between them, a
	// notice's button in the middle, or the Daily Trivia's card's at the left.
	const gear = box(1216, 20, 44, 44);
	const play = box(1075, 632, 181, 64);

	it('goes up or down to a control off to the side before one in line, where it’s nearer', () => {
		const notice = box(852, 85, 69, 38);
		expect(nearestInDirection(gear, [play, notice], 'down')).toBe(1);
		expect(nearestInDirection(play, [gear, notice], 'up')).toBe(1);
	});

	it('goes up or down past a control off to the side to one in line, where that one’s nearer', () => {
		const card = box(293, 144, 91, 44);
		expect(nearestInDirection(gear, [card, play], 'down')).toBe(1);
		expect(nearestInDirection(play, [card, gear], 'up')).toBe(1);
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

	it('moves to the nearer of two in line, one past the other, however far off center', () => {
		const top = box(0, 0);
		const narrow = box(0, 50, 40);
		const bottom = box(0, 100);
		expect(nearestInDirection(top, [bottom, narrow], 'down')).toBe(1);
		expect(nearestInDirection(bottom, [top, narrow], 'up')).toBe(1);
	});

	it('takes one of two controls in line at one spot with no height', () => {
		const flat = box(0, 50, 100, 0);
		expect(nearestInDirection(box(0, 0), [flat, { ...flat }], 'down')).toBe(0);
	});

	it('breaks a tie with the first candidate', () => {
		const middle = box(110, 0);
		const above = [box(55, -50), box(165, -50)];
		expect(nearestInDirection(middle, above, 'up')).toBe(0);
	});
});

describe('nearestInDirection in a wrap of chips of uneven widths', () => {
	/** Chips as a wrap lays them out: each as wide as its name, 6px apart, in rows `width` wide. */
	function wrap(widths: readonly number[], width = 360): Rect[][] {
		const rows: Rect[][] = [];
		let row: Rect[] = [];
		let left = 0;
		for (const chip of widths) {
			if (row.length > 0 && left + chip > width) {
				rows.push(row);
				row = [];
				left = 0;
			}
			row.push(box(left, rows.length * 38, chip, 32));
			left += chip + 6;
		}
		return [...rows, row];
	}

	/** Where a press in `direction` takes the focus from the chip at `at`, as the page asks it. */
	function press(chips: readonly Rect[], at: number, direction: Direction): number | undefined {
		const others = chips.filter((_, index) => index !== at);
		const next = nearestInDirection(chips[at]!, others, direction);
		return next === undefined ? undefined : chips.indexOf(others[next]!);
	}

	/** Every chip a d-pad reaches from the one at `start`, pressing every way from each it reaches. */
	function reachedFrom(chips: readonly Rect[], start: number): Set<number> {
		const reached = new Set([start]);
		const queue = [start];
		for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
			for (const direction of ['up', 'down', 'left', 'right'] as const) {
				const next = press(chips, at, direction);
				if (next !== undefined && !reached.has(next)) {
					reached.add(next);
					queue.push(next);
				}
			}
		}
		return reached;
	}

	// Chips as wide as the names of categories, in a wrap as narrow as a phone's.
	const WIDTHS = [
		62, 87, 83, 222, 140, 98, 175, 120, 66, 190, 104, 77, 158, 233, 91, 129, 70, 186, 112, 95, 148,
		81, 205, 118, 73, 164, 99, 136, 210, 85, 127, 60, 182, 109, 94, 151,
	];
	// A row of narrower chips between two rows of wider ones lined up: each chip above and below is
	// more nearly in line with one of the other wide row than with the narrow ones next to it.
	const LINED_UP = [200, 150, 87, 83, 150, 200, 150];

	it('goes down and up a row of narrow chips between two rows of wider ones lined up', () => {
		const rows = wrap(LINED_UP);
		expect(rows.map((row) => row.length)).toEqual([2, 3, 2]);
		const chips = rows.flat();
		const middle = new Set([2, 3, 4]);
		for (const above of [0, 1]) expect(middle).toContain(press(chips, above, 'down'));
		for (const below of [5, 6]) expect(middle).toContain(press(chips, below, 'up'));
	});

	it('goes from each row to the next one down, and to the one before up', () => {
		const rows = wrap(WIDTHS);
		const chips = rows.flat();
		const rowOf = (index: number | undefined) =>
			rows.findIndex((row) => index !== undefined && row.includes(chips[index]!));
		rows.forEach((row, index) => {
			const first = chips.indexOf(row[0]!);
			if (index + 1 < rows.length) expect(rowOf(press(chips, first, 'down'))).toBe(index + 1);
			if (index > 0) expect(rowOf(press(chips, first, 'up'))).toBe(index - 1);
		});
	});

	it('goes along each row, right to its end and left back to its start', () => {
		const rows = wrap(WIDTHS);
		const chips = rows.flat();
		for (const row of rows) {
			const indexes = row.map((chip) => chips.indexOf(chip));
			const right = indexes.slice(0, -1).map((index) => press(chips, index, 'right'));
			const left = indexes.slice(1).map((index) => press(chips, index, 'left'));
			expect(right).toEqual(indexes.slice(1));
			expect(left).toEqual(indexes.slice(0, -1));
		}
	});

	it('goes from a row’s end down to a shorter row under it, none of whose chips is in line', () => {
		const rows = wrap([100, 100, 140, 205, 160, 190]);
		expect(rows.map((row) => row.length)).toEqual([3, 1, 2]);
		const chips = rows.flat();
		expect(press(chips, 2, 'down')).toBe(3);
		expect(press(chips, 5, 'up')).toBe(3);
	});

	it('reaches every chip from the first one and from the last', () => {
		for (const widths of [LINED_UP, WIDTHS]) {
			const chips = wrap(widths).flat();
			expect(reachedFrom(chips, 0).size).toBe(chips.length);
			expect(reachedFrom(chips, chips.length - 1).size).toBe(chips.length);
		}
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
