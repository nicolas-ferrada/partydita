import { describe, expect, it } from 'vitest';
import { FIRST_SCREEN_MS, HEAP_GROWTH, LONG_TASK_MS, PLAZA_MS, WEBGL_GROWTH } from './budget.ts';
import type { LoadResult } from './load.ts';
import { formatBudgets, judgeBudgets, leaks, loadTasks, table } from './report.ts';
import type { Memory } from './stats.ts';

const webgl = { programs: 18, textures: 5, geometries: 27, renderers: 1 };
const memory = (change: Partial<Memory> = {}): Memory => ({ heap: 20_000_000, webgl, ...change });

const load = (
	change: Partial<LoadResult & { budgeted: boolean }> = {},
): LoadResult & { budgeted: boolean } => ({
	profile: 'Phone',
	firstPaint: 900,
	firstScreen: 1_000,
	firstButton: 1_000,
	plaza: 3_000,
	bytesBeforeFirstScreen: 120_000,
	longTasks: [],
	budgeted: true,
	...change,
});

describe('table', () => {
	it('lines up each column to its widest cell, the first one to the left', () => {
		expect(
			table([
				['', 'fps', 'tier'],
				['In the plaza', '32.0', 'low'],
				['At a game', '30.0', 'high'],
			]),
		).toEqual([
			'                 fps  tier',
			'  In the plaza  32.0   low',
			'  At a game     30.0  high',
		]);
	});
});

describe('leaks', () => {
	it('finds none where the memory came back', () => {
		expect(leaks(memory(), memory({ heap: 20_000_000 + HEAP_GROWTH }))).toEqual([]);
		expect(leaks(memory(), memory({ heap: 10_000_000 }))).toEqual([]);
	});

	it('finds the heap grown past its margin', () => {
		const found = leaks(memory(), memory({ heap: 20_000_001 + HEAP_GROWTH }));
		expect(found).toHaveLength(1);
		expect(found[0]).toContain('JS heap');
	});

	it('finds each WebGL resource the plaza holds more of', () => {
		const more = WEBGL_GROWTH + 1;
		const found = leaks(
			memory(),
			memory({
				webgl: { ...webgl, textures: webgl.textures + more, geometries: webgl.geometries + more },
			}),
		);
		expect(found).toHaveLength(2);
		expect(found[0]).toContain('textures');
		expect(found[1]).toContain('geometries');
	});

	it('leaves the renderers alone, which come and go with portraits', () => {
		expect(leaks(memory(), memory({ webgl: { ...webgl, renderers: 3 } }))).toEqual([]);
	});

	it('says so when the plaza is gone after the soak, as nothing could be counted', () => {
		expect(leaks(memory(), memory({ webgl: null }))).toHaveLength(1);
	});
});

describe('judgeBudgets', () => {
	it('judges each load budget on a budgeted profile, and the long tasks of every chunk', () => {
		const judged = judgeBudgets(
			[
				load({ longTasks: [{ start: 10, duration: LONG_TASK_MS + 1 }] }),
				load({ profile: 'Desktop', budgeted: false }),
			],
			[{ name: 'Your profile', stats: { count: 1, longest: LONG_TASK_MS, blocking: 1 } }],
		);
		expect(judged.map(({ within }) => within)).toEqual([true, true, false, true]);
		expect(judged.every(({ line }) => !line.includes('Desktop'))).toBe(true);
	});

	it('holds a milestone at its budget, and fails one past it or one that never came', () => {
		const [atScreen, atPlaza] = judgeBudgets(
			[load({ firstScreen: FIRST_SCREEN_MS, plaza: PLAZA_MS })],
			[],
		);
		expect([atScreen?.within, atPlaza?.within]).toEqual([true, true]);
		const [late, never] = judgeBudgets(
			[load({ firstScreen: FIRST_SCREEN_MS + 1, plaza: null })],
			[],
		);
		expect([late?.within, never?.within]).toEqual([false, false]);
		expect(never?.line).toContain('never came');
	});

	it('writes each one within or over', () => {
		const lines = formatBudgets(judgeBudgets([load({ plaza: PLAZA_MS + 1 })], []));
		expect(lines.slice(1).map((line) => line.trim().split(/\s+/)[0])).toEqual([
			'within',
			'OVER',
			'within',
		]);
	});
});

describe('loadTasks', () => {
	it("splits a load's long tasks at its first screen", () => {
		const tasks = loadTasks(
			load({
				firstScreen: 1_000,
				longTasks: [
					{ start: 500, duration: 400 },
					{ start: 1_200, duration: 100 },
				],
			}),
		);
		expect(tasks).toEqual({
			entry: { count: 1, longest: 400, blocking: 350 },
			plaza: { count: 1, longest: 100, blocking: 50 },
		});
	});

	it("counts them all as the entry's where the first screen never came", () => {
		const tasks = loadTasks(load({ firstScreen: null, longTasks: [{ start: 1, duration: 99 }] }));
		expect(tasks.entry.count).toBe(1);
		expect(tasks.plaza.count).toBe(0);
	});
});
