// A drawing drawn again stroke by stroke, as it was made: each stroke takes the time it took, with a
// short pause between strokes, all of it sped up to fit in the time the replay has. A stroke held
// for long, as one drawn with the keys, would otherwise take the replay's whole time. A fill, a single
// point, shows whole as its moment comes. The strokes done are the drawing's own, never copies, so
// that what a painter keeps for them (`fills.ts`) holds frame after frame.
import type { Drawing, Stroke } from './drawing';

/** The pause between one stroke and the next, before any speeding up. */
export const STROKE_GAP_MS = 120;

/** The least a stroke takes, so that a dot still shows being made. */
export const STROKE_LEAST_MS = 60;

export interface ReplayPlan {
	readonly drawing: Drawing;
	/** When each stroke starts and ends, in milliseconds from the replay's start. */
	readonly starts: readonly number[];
	readonly ends: readonly number[];
	/** How long the whole replay takes. */
	readonly length: number;
}

/** The replay of `drawing`, sped up where it would take longer than `longest` milliseconds. */
export function planReplay(drawing: Drawing, longest: number): ReplayPlan {
	const takes = drawing.map((stroke) => Math.max(stroke.ms, STROKE_LEAST_MS));
	const natural =
		takes.reduce((sum, ms) => sum + ms, 0) + Math.max(0, drawing.length - 1) * STROKE_GAP_MS;
	const pace = natural > longest ? longest / natural : 1;
	const starts: number[] = [];
	const ends: number[] = [];
	let at = 0;
	takes.forEach((ms, i) => {
		if (i > 0) at += STROKE_GAP_MS * pace;
		starts.push(at);
		at += ms * pace;
		ends.push(at);
	});
	return { drawing, starts, ends, length: at };
}

/** A stroke with only its first `count` points. */
function cut(stroke: Stroke, count: number): Stroke {
	return { ...stroke, points: stroke.points.slice(0, count * 2) };
}

/** What the replay shows `ms` milliseconds in: the strokes done, and the one being drawn so far. */
export function replayAt(plan: ReplayPlan, ms: number): Drawing {
	const shown: Stroke[] = [];
	plan.drawing.forEach((stroke, i) => {
		const start = plan.starts[i] ?? 0;
		const end = plan.ends[i] ?? 0;
		if (ms >= end) {
			shown.push(stroke);
		} else if (ms >= start) {
			const share = (ms - start) / (end - start);
			const count = stroke.points.length / 2;
			shown.push(cut(stroke, Math.max(1, Math.ceil(share * count))));
		}
	});
	return shown;
}
