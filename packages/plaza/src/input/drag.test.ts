import { describe, expect, it } from 'vitest';
import { DRAG_REACH, dragDirection, dragSteers, isDrag, knobAt } from './drag';
import { STILL } from './screen';
import { TAP } from './tap';

const FROM = { x: 200, y: 400 };
const length = ({ x, y }: { x: number; y: number }): number => Math.hypot(x, y);

describe('dragSteers', () => {
	it('lets a finger’s or a pen’s drag steer, and one the browser can’t name, but not a mouse’s', () => {
		expect(dragSteers('touch')).toBe(true);
		expect(dragSteers('pen')).toBe(true);
		expect(dragSteers('')).toBe(true);
		expect(dragSteers('mouse')).toBe(false);
	});
});

describe('isDrag', () => {
	it('takes a press past a tap’s stray for a drag, and none within it', () => {
		expect(isDrag(FROM, { x: 200 + TAP.slop, y: 400 })).toBe(false);
		expect(isDrag(FROM, { x: 200, y: 400 - TAP.slop - 1 })).toBe(true);
	});
});

describe('dragDirection', () => {
	it('is still within a tap’s stray', () => {
		expect(dragDirection(FROM, FROM)).toEqual(STILL);
		expect(dragDirection(FROM, { x: 200 - TAP.slop, y: 400 })).toEqual(STILL);
	});

	it('points up the screen for a drag up the page, and right for one to the right', () => {
		const up = dragDirection(FROM, { x: 200, y: 400 - DRAG_REACH });
		expect(up.x).toBeCloseTo(0);
		expect(up.y).toBeCloseTo(1);
		const right = dragDirection(FROM, { x: 200 + DRAG_REACH, y: 400 });
		expect(right.x).toBeCloseTo(1);
		expect(right.y).toBeCloseTo(0);
		const down = dragDirection(FROM, { x: 200, y: 400 + DRAG_REACH });
		expect(down.y).toBeCloseTo(-1);
	});

	it('grows from nothing past a tap’s stray to all the way at its reach, and no further', () => {
		const near = dragDirection(FROM, { x: 200 + TAP.slop + 1, y: 400 });
		expect(near.x).toBeGreaterThan(0);
		expect(near.x).toBeLessThan(0.05);
		const halfway = dragDirection(FROM, { x: 200 + (TAP.slop + DRAG_REACH) / 2, y: 400 });
		expect(halfway.x).toBeCloseTo(0.5);
		const far = dragDirection(FROM, { x: 200 + 4 * DRAG_REACH, y: 400 - 4 * DRAG_REACH });
		expect(length(far)).toBeCloseTo(1);
		expect(far.x).toBeCloseTo(Math.SQRT1_2);
		expect(far.y).toBeCloseTo(Math.SQRT1_2);
	});
});

describe('knobAt', () => {
	it('sits under the finger within the reach, and on the rim past it, the same way', () => {
		expect(knobAt(FROM, { x: 220, y: 390 })).toEqual({ x: 20, y: -10 });
		const held = knobAt(FROM, { x: 200 - 3 * DRAG_REACH, y: 400 + 4 * DRAG_REACH });
		expect(length(held)).toBeCloseTo(DRAG_REACH);
		expect(held.x).toBeCloseTo(-0.6 * DRAG_REACH);
		expect(held.y).toBeCloseTo(0.8 * DRAG_REACH);
	});
});
