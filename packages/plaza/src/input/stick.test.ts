import { describe, expect, it } from 'vitest';
import { DEAD_ZONE, leftStick, pastDeadZone, type PadAxes } from './stick';

const length = (d: { x: number; y: number }): number => Math.hypot(d.x, d.y);

describe('pastDeadZone', () => {
	it('stays still within the dead zone, as a stick at rest or drifting', () => {
		expect(pastDeadZone(0, 0)).toEqual({ x: 0, y: 0 });
		expect(pastDeadZone(0.1, -0.1)).toEqual({ x: 0, y: 0 });
		expect(pastDeadZone(DEAD_ZONE, 0)).toEqual({ x: 0, y: 0 });
	});

	it('starts from nothing just past the dead zone, so walking never starts with a jump', () => {
		expect(length(pastDeadZone(DEAD_ZONE + 0.001, 0))).toBeLessThan(0.01);
	});

	it('grows with the tilt, keeping its way, to all the way at full tilt', () => {
		const half = pastDeadZone(0, (1 + DEAD_ZONE) / 2);
		expect(half.x).toBe(0);
		expect(half.y).toBeCloseTo(0.5);
		expect(length(pastDeadZone(0.6, 0.8))).toBeCloseTo(1);
		const way = pastDeadZone(-0.3, 0.4);
		expect(way.y / way.x).toBeCloseTo(0.4 / -0.3);
	});

	it('never goes past all the way, at the corners of a square gate', () => {
		expect(length(pastDeadZone(1, 1))).toBeCloseTo(1);
	});

	it('takes nothing that is not a number as a tilt', () => {
		expect(pastDeadZone(Number.NaN, 0)).toEqual({ x: 0, y: 0 });
	});
});

describe('leftStick', () => {
	const pad = (x: number, y: number, mapping = 'standard'): PadAxes => ({
		mapping,
		axes: [x, y, 0.9, 0.9],
	});

	it('reads the left stick of a standard gamepad, up the screen when pushed up', () => {
		const way = leftStick([pad(0, -1)]);
		expect(way.x).toBeCloseTo(0);
		expect(way.y).toBeCloseTo(1);
		expect(leftStick([pad(1, 0)]).x).toBeCloseTo(1);
	});

	it('takes the stick tilted furthest of several gamepads', () => {
		expect(leftStick([pad(0.3, 0), pad(-0.9, 0)]).x).toBeLessThan(-0.8);
	});

	it('leaves out a gamepad the browser has no mapping for', () => {
		expect(leftStick([pad(1, 0, '')])).toEqual({ x: 0, y: 0 });
	});

	it('stays still with no gamepad, or with sticks at rest', () => {
		expect(leftStick([])).toEqual({ x: 0, y: 0 });
		expect(leftStick([pad(0.05, -0.08)])).toEqual({ x: 0, y: 0 });
		expect(leftStick([{ mapping: 'standard', axes: [] }])).toEqual({ x: 0, y: 0 });
	});
});
