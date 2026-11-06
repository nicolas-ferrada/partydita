import { describe, expect, it } from 'vitest';
import type { PadButton } from './mapping';
import { createPressTracker, REPEAT_DELAY_MS, REPEAT_INTERVAL_MS } from './presses';

const held = (...buttons: PadButton[]): ReadonlySet<PadButton> => new Set(buttons);
const NONE = held();

describe('createPressTracker', () => {
	it('gives a button once when it goes down, not on every frame it stays down', () => {
		const track = createPressTracker();
		expect(track(held('a'), 0)).toEqual(['a']);
		expect(track(held('a'), 16)).toEqual([]);
		expect(track(held('a'), 32)).toEqual([]);
	});

	it('gives it again after it was let go', () => {
		const track = createPressTracker();
		track(held('b'), 0);
		expect(track(NONE, 16)).toEqual([]);
		expect(track(held('b'), 32)).toEqual(['b']);
	});

	it('repeats a held direction after the delay, then at the interval', () => {
		const track = createPressTracker();
		expect(track(held('down'), 0)).toEqual(['down']);
		expect(track(held('down'), REPEAT_DELAY_MS - 1)).toEqual([]);
		expect(track(held('down'), REPEAT_DELAY_MS)).toEqual(['down']);
		expect(track(held('down'), REPEAT_DELAY_MS + REPEAT_INTERVAL_MS - 1)).toEqual([]);
		expect(track(held('down'), REPEAT_DELAY_MS + REPEAT_INTERVAL_MS)).toEqual(['down']);
	});

	it('repeats once on a late frame, however long it came after', () => {
		const track = createPressTracker();
		track(held('left'), 0);
		expect(track(held('left'), REPEAT_DELAY_MS + 10 * REPEAT_INTERVAL_MS)).toEqual(['left']);
	});

	it('never repeats A or B', () => {
		const track = createPressTracker();
		track(held('a', 'b'), 0);
		expect(track(held('a', 'b'), 10 * REPEAT_DELAY_MS)).toEqual([]);
	});

	it('starts a direction’s delay over after it was let go', () => {
		const track = createPressTracker();
		track(held('up'), 0);
		track(NONE, 100);
		expect(track(held('up'), 200)).toEqual(['up']);
		expect(track(held('up'), REPEAT_DELAY_MS)).toEqual([]);
		expect(track(held('up'), 200 + REPEAT_DELAY_MS)).toEqual(['up']);
	});

	it('gives every button that goes down in a frame, and only those', () => {
		const track = createPressTracker();
		expect(track(held('a', 'right'), 0)).toEqual(['a', 'right']);
		expect(track(held('a', 'right', 'b'), 16)).toEqual(['b']);
	});
});
