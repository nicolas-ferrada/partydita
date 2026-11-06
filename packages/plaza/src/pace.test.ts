import { describe, expect, it } from 'vitest';
import { CAP_FPS, capDivisor, createPacer, refreshRate } from './pace';

/** `count` intervals of a screen refreshing at `hz`. */
const intervalsAt = (hz: number, count = 60): number[] =>
	Array.from({ length: count }, () => 1000 / hz);

/**
 * Which of `refreshes` at `hz` a pacer aiming for `target` draws on, once it has measured the
 * screen while drawing every refresh.
 */
function drawnOf(hz: number, refreshes: number, target: number, capped = true): boolean[] {
	let measured = false;
	const pacer = createPacer(target, () => measured && capped);
	let now = 0;
	for (let i = 0; i < 30; i++) pacer.due((now += 1000 / hz));
	measured = true;
	return Array.from({ length: refreshes }, () => pacer.due((now += 1000 / hz)));
}

describe('refreshRate', () => {
	it('is the median interval as a rate', () => {
		expect(refreshRate(intervalsAt(144))).toBeCloseTo(144);
		expect(refreshRate(intervalsAt(90))).toBeCloseTo(90);
	});

	it("isn't moved by dropped frames", () => {
		const intervals = [...intervalsAt(60, 40), ...intervalsAt(30, 10), ...intervalsAt(20, 5)];
		expect(refreshRate(intervals)).toBeCloseTo(60);
	});

	it('takes the common 60 Hz until it has measured enough', () => {
		expect(refreshRate([])).toBe(60);
		expect(refreshRate(intervalsAt(120, 3))).toBe(60);
	});
});

describe('capDivisor', () => {
	// The worked examples of docs/architecture.md § 5.
	it.each([
		[60, 2],
		[90, 3],
		[120, 4],
	])('on a phone, a %i Hz screen draws every %i refreshes, at 30 fps', (hz, n) => {
		expect(capDivisor(hz, CAP_FPS.mobile)).toBe(n);
		expect(hz / n).toBeCloseTo(30);
	});

	it.each([
		[60, 1, 60],
		[120, 2, 60],
		[144, 2, 72],
		[165, 3, 55],
	])('on a computer, a %i Hz screen draws every %i refreshes, at %i fps', (hz, n, fps) => {
		expect(capDivisor(hz, CAP_FPS.desktop)).toBe(n);
		expect(hz / n).toBeCloseTo(fps);
	});

	it('gives a tie to the higher rate, even when the measured rate wobbles', () => {
		// 72 and 48 fps are both 12 from 60.
		expect(capDivisor(144, 60)).toBe(2);
		expect(capDivisor(144.9, 60)).toBe(2);
		expect(capDivisor(142.9, 60)).toBe(2);
		// 33 fps is only half a frame per second further from 30 than 27.5.
		expect(capDivisor(165, 30)).toBe(5);
	});

	it('picks the closer rate once it is clearly closer', () => {
		expect(capDivisor(144, 30)).toBe(5);
		expect(capDivisor(240, 60)).toBe(4);
		expect(capDivisor(100, 60)).toBe(2);
	});

	it('never takes fewer than one refresh per frame', () => {
		expect(capDivisor(30, 60)).toBe(1);
		expect(capDivisor(24, 30)).toBe(1);
	});
});

describe('createPacer', () => {
	it('draws on every refresh while uncapped', () => {
		expect(drawnOf(120, 8, 30, false)).toEqual(Array(8).fill(true));
	});

	it('draws on every n-th refresh while capped, evenly', () => {
		expect(drawnOf(120, 8, 30)).toEqual([true, false, false, false, true, false, false, false]);
		expect(drawnOf(144, 6, 60)).toEqual([true, false, true, false, true, false]);
		expect(drawnOf(60, 3, 60)).toEqual([true, true, true]);
	});

	it('measures the screen on every refresh, drawn or not', () => {
		let capped = false;
		const pacer = createPacer(30, () => capped);
		let now = 0;
		for (let i = 0; i < 20; i++) pacer.due((now += 1000 / 60));
		capped = true;
		for (let i = 0; i < 240; i++) pacer.due((now += 1000 / 90));
		expect(pacer.refreshRate).toBeCloseTo(90);
	});

	it("doesn't count a pause as an interval between refreshes", () => {
		const pacer = createPacer(30, () => false);
		let now = 0;
		for (let i = 0; i < 11; i++) pacer.due((now += 1000 / 120));
		pacer.pause();
		// Short enough to pass for a slow refresh: only the pause tells it apart.
		for (let i = 0; i < 10; i++) {
			pacer.due((now += 50));
			pacer.pause();
		}
		expect(pacer.refreshRate).toBeCloseTo(120);
	});

	it('draws on the first refresh after the cap lifts', () => {
		let capped = true;
		const pacer = createPacer(30, () => capped);
		let now = 0;
		for (let i = 0; i < 20; i++) pacer.due((now += 1000 / 120));
		expect(pacer.due((now += 1000 / 120))).toBe(false);
		capped = false;
		expect(pacer.due(now + 1000 / 120)).toBe(true);
	});
});
