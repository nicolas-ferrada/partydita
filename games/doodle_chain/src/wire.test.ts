import type { Drawing, Stroke } from '@partydita/game-kit/draw/drawing';
import { DOODLE_DRAWING_MAX_BYTES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fits, fromWire, toWire } from './wire';

const stroke = (points: number[]): Stroke => ({
	ink: 2,
	thickness: 1,
	eraser: false,
	points,
	ms: 400,
});

describe('a drawing on the wire', () => {
	it('goes as base64 and comes back the same', () => {
		const drawing: Drawing = [stroke([10, 10, 40, 60, 200, 300]), stroke([500, 12])];
		const wire = toWire(drawing);
		expect(wire).toMatch(/^[A-Za-z0-9+/]+={0,2}$/);
		expect(fromWire(wire)).toEqual(drawing);
	});

	it('reads nothing from what isn’t a drawing', () => {
		expect(fromWire('not base64!')).toBeUndefined();
		expect(fromWire(btoa('nope'))).toBeUndefined();
	});

	it('fits while its bytes are within what the room takes', () => {
		expect(fits([stroke([1, 1, 2, 2])])).toBe(true);
		// Every point a big step from the one before takes a few bytes.
		const points = Array.from({ length: DOODLE_DRAWING_MAX_BYTES }, (_, i) =>
			Math.floor(i / 2) % 2 ? 0 : 512,
		);
		expect(fits([stroke(points)])).toBe(false);
	});
});
