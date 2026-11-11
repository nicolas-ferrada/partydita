// The check's report: what it measured, as tables, each budget against what it measured, and the
// leaks, which fail it.
import {
	FIRST_SCREEN_MS,
	HEAP_GROWTH,
	LONG_TASK_MS,
	MB,
	PLAZA_MS,
	WEBGL_GROWTH,
} from './budget.ts';
import type { LoadResult } from './load.ts';
import type { WebGLCounts } from './probe.ts';
import {
	longTaskStats,
	tasksBetween,
	type FrameStats,
	type LongTaskStats,
	type Memory,
} from './stats.ts';

const NONE = '-';
const ms = (value: number | null): string => (value === null ? NONE : `${Math.round(value)} ms`);
const seconds = (value: number | null): string =>
	value === null ? NONE : `${(value / 1000).toFixed(2)} s`;
const kb = (bytes: number | null): string =>
	bytes === null ? NONE : `${(bytes / 1000).toFixed(1)} KB`;
const mb = (bytes: number): string => `${(bytes / MB).toFixed(1)} MB`;
const signed = (value: number, unit: (value: number) => string): string =>
	`${value >= 0 ? '+' : '-'}${unit(Math.abs(value))}`;

/** Rows of cells as lines, each column as wide as its widest cell, the first one left-aligned. */
export function table(rows: readonly (readonly string[])[]): string[] {
	const widths = rows.reduce<number[]>(
		(most, row) => row.map((cell, i) => Math.max(most[i] ?? 0, cell.length)),
		[],
	);
	return rows.map((row) =>
		`  ${row.map((cell, i) => (i === 0 ? cell.padEnd(widths[i] ?? 0) : cell.padStart(widths[i] ?? 0))).join('  ')}`.trimEnd(),
	);
}

const tasks = ({ count, longest, blocking }: LongTaskStats): string[] => [
	String(count),
	count === 0 ? NONE : ms(longest),
	ms(blocking),
];

/** The cold loads: each milestone, the bytes before the first screen, and their long tasks. */
export function formatLoads(loads: readonly LoadResult[]): string[] {
	return [
		'Cold loads of the production build, from the navigation:',
		...table([
			[
				'',
				'first paint',
				'first screen',
				'first button',
				'plaza',
				'before 1st screen',
				'long tasks',
				'longest',
				'over 50 ms',
			],
			...loads.map((load) => [
				load.profile,
				seconds(load.firstPaint),
				seconds(load.firstScreen),
				seconds(load.firstButton),
				seconds(load.plaza),
				kb(load.bytesBeforeFirstScreen),
				...tasks(longTaskStats(load.longTasks)),
			]),
		]),
	];
}

export interface FramesRow {
	readonly name: string;
	readonly stats: FrameStats;
	/** The tier the 3D plaza drew at as the frames ended, or null where it didn't say. */
	readonly tier: string | null;
}

/** The plaza's frames: their pace, the slow ones, and the tier it reached. */
export function formatFrames(heading: string, rows: readonly FramesRow[]): string[] {
	const fixed = (value: number | null, digits: number): string =>
		value === null ? NONE : value.toFixed(digits);
	return [
		heading,
		...table([
			['', 'frames', 'fps', 'p50', 'p95', 'worst', 'over 50 ms', 'tier'],
			...rows.map(({ name, stats, tier }) => [
				name,
				String(stats.frames),
				fixed(stats.fps, 1),
				stats.p50 === null ? NONE : `${fixed(stats.p50, 1)} ms`,
				stats.p95 === null ? NONE : `${fixed(stats.p95, 1)} ms`,
				stats.worst === null ? NONE : `${fixed(stats.worst, 1)} ms`,
				String(stats.slow),
				tier ?? NONE,
			]),
		]),
	];
}

export interface TasksRow {
	readonly name: string;
	readonly stats: LongTaskStats;
}

/** Each chunk's long tasks as it loads and mounts. */
export function formatTasks(heading: string, rows: readonly TasksRow[]): string[] {
	return [
		heading,
		...table([
			['', 'long tasks', 'longest', 'over 50 ms'],
			...rows.map(({ name, stats }) => [name, ...tasks(stats)]),
		]),
	];
}

const WEBGL: readonly (keyof WebGLCounts)[] = ['programs', 'textures', 'geometries', 'renderers'];

/** The memory before and after the soak, and how much it grew, against what it may. */
export function formatMemory(heading: string, before: Memory, after: Memory): string[] {
	const count = (counts: WebGLCounts | null, key: keyof WebGLCounts): string =>
		counts === null ? NONE : String(counts[key]);
	const grew = (key: keyof WebGLCounts): string =>
		before.webgl === null || after.webgl === null
			? NONE
			: signed(after.webgl[key] - before.webgl[key], String);
	return [
		heading,
		...table([
			['', 'before', 'after', 'growth', 'leak over'],
			[
				'JS heap',
				mb(before.heap),
				mb(after.heap),
				signed(after.heap - before.heap, mb),
				mb(HEAP_GROWTH),
			],
			...WEBGL.map((key) => [
				`WebGL ${key}`,
				count(before.webgl, key),
				count(after.webgl, key),
				grew(key),
				// three.js's renderers come and go with portraits: reported only.
				key === 'renderers' ? NONE : String(WEBGL_GROWTH),
			]),
		]),
	];
}

/** The leaks the soak shows, a line each: none when memory grew no more than it may. */
export function leaks(before: Memory, after: Memory): string[] {
	const found: string[] = [];
	const heap = after.heap - before.heap;
	if (heap > HEAP_GROWTH) {
		found.push(`The JS heap grew by ${mb(heap)} over the soak, more than ${mb(HEAP_GROWTH)}.`);
	}
	if (before.webgl !== null && after.webgl === null) {
		found.push("The 3D plaza was gone after the soak, so its WebGL resources couldn't be counted.");
	}
	if (before.webgl !== null && after.webgl !== null) {
		for (const key of ['programs', 'textures', 'geometries'] as const) {
			const more = after.webgl[key] - before.webgl[key];
			if (more > WEBGL_GROWTH) {
				found.push(
					`The 3D plaza holds ${more} more WebGL ${key} after the soak (${before.webgl[key]} to ${after.webgl[key]}), more than ${WEBGL_GROWTH}.`,
				);
			}
		}
	}
	return found;
}

/** A budget against a measure: the measure's name, its value, and whether it's within. */
export interface Judged {
	readonly line: string;
	readonly within: boolean;
}

const judged = (
	what: string,
	value: number | null,
	budget: number,
	unit: (n: number) => string,
): Judged => ({
	line: `${what}: ${value === null ? 'never came' : unit(value)}, against ${unit(budget)}`,
	within: value !== null && value <= budget,
});

/**
 * Each load budget on each budgeted profile, and the long-task one on every chunk timed on the
 * phone: reported, never failing the check.
 */
export function judgeBudgets(
	loads: readonly (LoadResult & { readonly budgeted: boolean })[],
	chunks: readonly TasksRow[],
): Judged[] {
	return [
		...loads
			.filter(({ budgeted }) => budgeted)
			.flatMap((load) => [
				judged(`${load.profile}, first screen`, load.firstScreen, FIRST_SCREEN_MS, seconds),
				judged(`${load.profile}, plaza`, load.plaza, PLAZA_MS, seconds),
				judged(
					`${load.profile}, longest task at load`,
					longTaskStats(load.longTasks).longest,
					LONG_TASK_MS,
					ms,
				),
			]),
		...chunks.map(({ name, stats }) =>
			judged(`${name}, longest task as it mounts`, stats.longest, LONG_TASK_MS, ms),
		),
	];
}

export function formatBudgets(budgets: readonly Judged[]): string[] {
	return [
		'Budgets, reported (times depend on the machine):',
		...budgets.map(({ line, within }) => `  ${within ? 'within' : 'OVER  '}  ${line}`),
	];
}

/**
 * A load's long tasks, split at its first screen: the entry's, until it shows, and the plaza's
 * after it, as its chunk loads and it draws. Without a first screen, they're all the entry's.
 */
export function loadTasks({ firstScreen, longTasks }: LoadResult): {
	entry: LongTaskStats;
	plaza: LongTaskStats;
} {
	const split = firstScreen ?? Number.POSITIVE_INFINITY;
	return {
		entry: longTaskStats(tasksBetween(longTasks, Number.NEGATIVE_INFINITY, split)),
		plaza: longTaskStats(tasksBetween(longTasks, split)),
	};
}
