import { describe, expect, it } from 'vitest';
import { createBufferHold, HOLD_MS } from './bufferHold';

const size = (width: number, height = 800, ratio = 1) => ({ width, height, ratio });

describe('createBufferHold', () => {
	it('makes the first buffer at once, held or not', () => {
		expect(createBufferHold(true).due(size(400), 0)).toBe(true);
		expect(createBufferHold(false).due(size(400), 0)).toBe(true);
	});

	it('makes nothing while the size stays the same', () => {
		const hold = createBufferHold(false);
		hold.due(size(400), 0);
		expect(hold.due(size(400), 16)).toBe(false);
	});

	it('follows every change at once on the graphics card', () => {
		const hold = createBufferHold(false);
		hold.due(size(400), 0);
		expect(hold.due(size(400, 700), 16)).toBe(true);
		expect(hold.due(size(400, 600), 32)).toBe(true);
		expect(hold.due(size(400, 600, 2), 48)).toBe(true);
	});

	it('on the CPU, keeps the buffer while the size changes, and makes it once it holds', () => {
		const hold = createBufferHold(true);
		hold.due(size(400), 0);
		let now = 1000;
		for (const height of [780, 700, 600, 500, 420, 400]) {
			now += 33;
			expect(hold.due(size(400, height), now)).toBe(false);
		}
		expect(hold.due(size(400, 400), now + HOLD_MS - 1)).toBe(false);
		expect(hold.due(size(400, 400), now + HOLD_MS)).toBe(true);
		expect(hold.due(size(400, 400), now + HOLD_MS + 33)).toBe(false);
	});

	it('on the CPU, makes it at once after a size held long enough', () => {
		const hold = createBufferHold(true);
		hold.due(size(400), 0);
		expect(hold.due(size(400, 2 * HOLD_MS), 5000)).toBe(false);
		expect(hold.due(size(400, 2 * HOLD_MS), 5000 + HOLD_MS)).toBe(true);
	});

	it('makes nothing once the size comes back to the buffer it has', () => {
		const hold = createBufferHold(true);
		hold.due(size(400), 0);
		expect(hold.due(size(400, 700), 100)).toBe(false);
		expect(hold.due(size(400), 133)).toBe(false);
		expect(hold.due(size(400), 133 + HOLD_MS)).toBe(false);
	});
});

describe("createBufferHold, on the views' move", () => {
	it('makes the size the move takes it to at once, on the CPU too', () => {
		const hold = createBufferHold(true);
		hold.due(size(400), 0);
		expect(hold.due(size(1200), 16, true)).toBe(true);
		expect(hold.due(size(1200), 32, true)).toBe(false);
	});
});
