import { describe, expect, it } from 'vitest';
import type { Drawing, Stroke } from './drawing';
import { planReplay, replayAt, STROKE_GAP_MS, STROKE_LEAST_MS } from './replay';

const line = (ms: number): Stroke => ({
	ink: 0,
	thickness: 0,
	eraser: false,
	points: [0, 0, 10, 0, 20, 0, 30, 0],
	ms,
});

describe('a drawing’s replay', () => {
	it('takes each stroke’s own time, with a pause between strokes', () => {
		const plan = planReplay([line(400), line(200)], 10_000);
		expect(plan.starts).toEqual([0, 400 + STROKE_GAP_MS]);
		expect(plan.ends).toEqual([400, 600 + STROKE_GAP_MS]);
		expect(plan.length).toBe(600 + STROKE_GAP_MS);
	});

	it('gives a stroke drawn at once the least a stroke takes', () => {
		expect(planReplay([line(0)], 10_000).length).toBe(STROKE_LEAST_MS);
	});

	it('speeds up to fit in its time', () => {
		const plan = planReplay([line(30_000), line(30_000)], 4000);
		expect(plan.length).toBeCloseTo(4000);
		expect(plan.ends[0]).toBeLessThan(plan.starts[1] ?? 0);
	});

	it('shows nothing before it starts, the strokes done, and the one being drawn so far', () => {
		const drawing: Drawing = [line(400), line(400)];
		const plan = planReplay(drawing, 10_000);
		expect(replayAt(plan, -1)).toEqual([]);
		expect(replayAt(plan, 0)[0]?.points).toEqual([0, 0]);
		expect(replayAt(plan, 200)[0]?.points).toEqual([0, 0, 10, 0]);
		expect(replayAt(plan, 400)).toEqual([drawing[0]]);
		expect(replayAt(plan, plan.length)).toEqual(drawing);
	});

	it('replays an empty drawing at once', () => {
		const plan = planReplay([], 4000);
		expect(plan.length).toBe(0);
		expect(replayAt(plan, 0)).toEqual([]);
	});
});
