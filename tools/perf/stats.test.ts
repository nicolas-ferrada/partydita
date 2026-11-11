import { describe, expect, it } from 'vitest';
import { frameStats, longTaskStats, percentile, tasksBetween } from './stats.ts';

describe('percentile', () => {
	it('takes the value at its nearest rank', () => {
		const sorted = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
		expect(percentile(sorted, 0.5)).toBe(50);
		expect(percentile(sorted, 0.95)).toBe(100);
		expect(percentile(sorted, 0.1)).toBe(10);
		expect(percentile(sorted, 0)).toBe(10);
	});

	it('has none for no values', () => {
		expect(percentile([], 0.5)).toBeNull();
	});
});

describe('frameStats', () => {
	it('works out the pace of frames from their times', () => {
		// Every 16 ms, one late at 66 ms, and one at 100 ms.
		const times = [0, 16, 32, 48, 114, 130, 230];
		const stats = frameStats(times);
		expect(stats.frames).toBe(7);
		expect(stats.fps).toBeCloseTo((6 * 1000) / 230);
		expect(stats.p50).toBe(16);
		expect(stats.worst).toBe(100);
		expect(stats.p95).toBe(100);
		expect(stats.slow).toBe(2);
	});

	it('has no pace with fewer than two frames', () => {
		expect(frameStats([5])).toEqual({
			frames: 1,
			fps: null,
			p50: null,
			p95: null,
			worst: null,
			slow: 0,
		});
	});
});

describe('longTaskStats', () => {
	it('counts them, the longest, and their time over 50 ms', () => {
		const stats = longTaskStats([
			{ start: 100, duration: 60 },
			{ start: 300, duration: 300 },
			{ start: 900, duration: 51 },
		]);
		expect(stats).toEqual({ count: 3, longest: 300, blocking: 10 + 250 + 1 });
	});

	it('is nothing for none', () => {
		expect(longTaskStats([])).toEqual({ count: 0, longest: 0, blocking: 0 });
	});
});

describe('tasksBetween', () => {
	const tasks = [
		{ start: 10, duration: 60 },
		{ start: 200, duration: 80 },
		{ start: 500, duration: 90 },
	];

	it('keeps the ones that started in the span, its end out', () => {
		expect(tasksBetween(tasks, 10, 500)).toEqual(tasks.slice(0, 2));
		expect(tasksBetween(tasks, 11)).toEqual(tasks.slice(1));
	});
});
