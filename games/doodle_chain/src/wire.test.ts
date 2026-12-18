import { type Drawing, FILL, type Stroke } from '@partydita/game-kit/draw/drawing';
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

	// The same fill the server's contract tests, as it goes on the wire.
	it('sends the bucket’s fill as the contract writes it', () => {
		const fill: Drawing = [{ ink: 4, thickness: FILL, eraser: false, points: [256, 300], ms: 0 }];
		expect(toWire(fill)).toBe('AQE0AAGAAqwC');
		expect(fromWire('AQE0AAGAAqwC')).toEqual(fill);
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

	it('counts a fill’s bytes too', () => {
		// A fill at 5, 5 takes 5 bytes, after the version and the count's 2.
		const fill: Stroke = { ink: 1, thickness: FILL, eraser: false, points: [5, 5], ms: 0 };
		const most = Math.floor((DOODLE_DRAWING_MAX_BYTES - 3) / 5);
		expect(fits(Array.from({ length: most }, () => fill))).toBe(true);
		expect(fits(Array.from({ length: most + 1 }, () => fill))).toBe(false);
	});
});
