import { describe, expect, it } from 'vitest';
import { createTapTracker, TAP } from './tap';

describe('createTapTracker', () => {
	it('takes a short press let go where it went down as a tap', () => {
		const taps = createTapTracker();
		taps.down(1, 100, 100, 0);
		taps.move(1, 103, 98);
		expect(taps.up(1, 104, 99, 120)).toBe(true);
	});

	it("doesn't take a drag, even one that comes back", () => {
		const taps = createTapTracker();
		taps.down(1, 100, 100, 0);
		taps.move(1, 100 + TAP.slop + 1, 100);
		taps.move(1, 100, 100);
		expect(taps.up(1, 100, 100, 200)).toBe(false);
	});

	it("doesn't take a press let go away from where it went down", () => {
		const taps = createTapTracker();
		taps.down(1, 100, 100, 0);
		expect(taps.up(1, 100, 100 + TAP.slop + 1, 50)).toBe(false);
	});

	it("doesn't take a long press", () => {
		const taps = createTapTracker();
		taps.down(1, 100, 100, 0);
		expect(taps.up(1, 100, 100, TAP.ms + 1)).toBe(false);
	});

	it("doesn't take a press the browser took over, or another pointer's", () => {
		const taps = createTapTracker();
		taps.down(1, 100, 100, 0);
		taps.cancel();
		expect(taps.up(1, 100, 100, 50)).toBe(false);
		taps.down(1, 100, 100, 0);
		expect(taps.up(2, 100, 100, 50)).toBe(false);
	});

	it('takes each tap once', () => {
		const taps = createTapTracker();
		taps.down(1, 10, 10, 0);
		expect(taps.up(1, 10, 10, 40)).toBe(true);
		expect(taps.up(1, 10, 10, 60)).toBe(false);
	});
});
