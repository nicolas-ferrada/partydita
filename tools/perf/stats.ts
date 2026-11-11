// What the check works out of what it measured: the frames' pace, the long tasks' weight, and how
// much the memory grew.
import type { LongTask, WebGLCounts } from './probe.ts';

/** A long task is one over this, as browsers report them: the time over it blocks the page. */
export const LONG_TASK_FLOOR_MS = 50;

/** A frame slower than this one shows as a stutter: the same bar as a long task's. */
export const SLOW_FRAME_MS = 50;

/** The value at `fraction` of `sorted`, by the nearest rank, or null for none. */
export function percentile(sorted: readonly number[], fraction: number): number | null {
	if (sorted.length === 0) return null;
	const rank = Math.ceil(fraction * sorted.length);
	return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1] ?? null;
}

export interface FrameStats {
	/** Frames drawn. */
	readonly frames: number;
	/** Frames a second, over the time between the first and the last. */
	readonly fps: number | null;
	/** The time between two frames, in milliseconds. */
	readonly p50: number | null;
	readonly p95: number | null;
	readonly worst: number | null;
	/** How many came over `SLOW_FRAME_MS` after the one before. */
	readonly slow: number;
}

/** The pace of frames drawn at `times`, in milliseconds, in order. */
export function frameStats(times: readonly number[]): FrameStats {
	const intervals = times.slice(1).map((time, i) => time - (times[i] ?? time));
	const sorted = [...intervals].sort((a, b) => a - b);
	const span = (times.at(-1) ?? 0) - (times[0] ?? 0);
	return {
		frames: times.length,
		fps: span > 0 ? (intervals.length * 1000) / span : null,
		p50: percentile(sorted, 0.5),
		p95: percentile(sorted, 0.95),
		worst: sorted.at(-1) ?? null,
		slow: intervals.filter((interval) => interval > SLOW_FRAME_MS).length,
	};
}

export interface LongTaskStats {
	readonly count: number;
	/** The longest, in milliseconds, or 0 with none. */
	readonly longest: number;
	/** Their time over `LONG_TASK_FLOOR_MS`, added up: how long they kept the page from answering. */
	readonly blocking: number;
}

export function longTaskStats(tasks: readonly LongTask[]): LongTaskStats {
	return {
		count: tasks.length,
		longest: Math.max(0, ...tasks.map(({ duration }) => duration)),
		blocking: tasks.reduce(
			(sum, { duration }) => sum + Math.max(0, duration - LONG_TASK_FLOOR_MS),
			0,
		),
	};
}

/** The long tasks that started from `from` until `to`, in milliseconds from the navigation. */
export const tasksBetween = (
	tasks: readonly LongTask[],
	from: number,
	to = Number.POSITIVE_INFINITY,
): LongTask[] => tasks.filter(({ start }) => start >= from && start < to);

/** What the page holds, after garbage collection. */
export interface Memory {
	/** The JS heap in use, in bytes. */
	readonly heap: number;
	/** What the 3D plaza holds on the graphics card, or null without a plaza. */
	readonly webgl: WebGLCounts | null;
}
