import { describe, expect, it } from 'vitest';
import { type Drawing, FILL, INKS, PAPER, SIDE, type Stroke, THICKNESSES } from './drawing';
import { type FillPainter, type Pen, paintDrawing, paintStroke } from './paint';
import { SIMPLIFY_TOLERANCE, simplify } from './simplify';

/** A pen that writes down what it's asked to do. */
function recorder(): { pen: Pen; calls: string[] } {
	const calls: string[] = [];
	const note =
		(name: string) =>
		(...args: number[]): void => {
			calls.push(`${name}(${args.join(',')})`);
		};
	const pen = {
		fillStyle: '',
		strokeStyle: '',
		lineWidth: 0,
		lineCap: 'butt',
		lineJoin: 'miter',
		beginPath: note('beginPath'),
		moveTo: note('moveTo'),
		lineTo: note('lineTo'),
		arc: note('arc'),
		fill: (path?: Path2D) => {
			calls.push(path ? 'fill(path)' : 'fill()');
		},
		stroke: note('stroke'),
		fillRect: note('fillRect'),
	} satisfies Pen;
	return { pen, calls };
}

/** A painter of fills that writes down which it's asked to paint, among the calls. */
function fillsInto(calls: string[]): FillPainter {
	return {
		paint: (_pen: Pen, drawing: Drawing, index: number) => {
			calls.push(`fill#${index}of${drawing.length}`);
		},
	};
}

const stroke = (points: number[], over: Partial<Stroke> = {}): Stroke => ({
	ink: 2,
	thickness: 2,
	eraser: false,
	points,
	ms: 100,
	...over,
});

describe('painting a drawing', () => {
	it('paints a single point as a dot as wide as the stroke', () => {
		const { pen, calls } = recorder();
		paintStroke(pen, stroke([7, 9]));
		expect(pen.fillStyle).toBe(INKS[2].color);
		expect(calls).toEqual([
			'beginPath()',
			`arc(7,9,${THICKNESSES[2].units / 2},0,${Math.PI * 2})`,
			'fill()',
		]);
	});

	it('runs a line straight from point to point, round at its ends and joints', () => {
		const { pen, calls } = recorder();
		paintStroke(pen, stroke([0, 0, 10, 0, 10, 10, 20, 10]));
		expect(pen.strokeStyle).toBe(INKS[2].color);
		expect(pen.lineWidth).toBe(THICKNESSES[2].units);
		expect(pen.lineCap).toBe('round');
		expect(pen.lineJoin).toBe('round');
		expect(calls).toEqual([
			'beginPath()',
			'moveTo(0,0)',
			'lineTo(10,0)',
			'lineTo(10,10)',
			'lineTo(20,10)',
			'stroke()',
		]);
	});

	it('paints the eraser’s strokes in the paper’s color', () => {
		const { pen } = recorder();
		paintStroke(pen, stroke([0, 0, 5, 5], { eraser: true }));
		expect(pen.strokeStyle).toBe(PAPER);
	});

	it('starts a drawing on fresh paper over the whole square', () => {
		const { pen, calls } = recorder();
		paintDrawing(pen, [stroke([1, 1])], fillsInto(calls));
		expect(calls[0]).toBe(`fillRect(0,0,${SIDE},${SIDE})`);
		expect(calls).toContain('fill()');
	});

	it('paints each fill in its place among the strokes, by its painter, and never as a line', () => {
		const { pen, calls } = recorder();
		const fill = stroke([40, 40], { thickness: FILL });
		paintStroke(pen, fill);
		expect(calls).toEqual([]);
		paintDrawing(pen, [stroke([1, 1]), fill, stroke([2, 2])], fillsInto(calls));
		expect(calls.filter((call) => call === 'fill()' || call.startsWith('fill#'))).toEqual([
			'fill()',
			'fill#1of3',
			'fill()',
		]);
	});
});

/** A pen that follows the line it paints, as points every quarter of a unit at most. */
function tracer(): { pen: Pen; trace: number[] } {
	const trace: number[] = [];
	const nothing = (): void => {};
	const pen = {
		fillStyle: '',
		strokeStyle: '',
		lineWidth: 0,
		lineCap: 'butt',
		lineJoin: 'miter',
		beginPath: nothing,
		moveTo: (x: number, y: number) => {
			trace.push(x, y);
		},
		lineTo: (x: number, y: number) => {
			const fx = trace[trace.length - 2] ?? x;
			const fy = trace[trace.length - 1] ?? y;
			const steps = Math.ceil(Math.hypot(x - fx, y - fy) * 4);
			for (let s = 1; s < steps; s++)
				trace.push(fx + ((x - fx) * s) / steps, fy + ((y - fy) * s) / steps);
			trace.push(x, y);
		},
		arc: nothing,
		fill: nothing,
		stroke: nothing,
		fillRect: nothing,
	} satisfies Pen;
	return { pen, trace };
}

/** How far the point at `x`, `y` is from the line through `trace`'s points. */
function distanceTo(trace: readonly number[], x: number, y: number): number {
	let least = Infinity;
	for (let i = 0; i + 3 < trace.length; i += 2) {
		const [ax = 0, ay = 0, bx = 0, by = 0] = trace.slice(i, i + 4);
		const dx = bx - ax;
		const dy = by - ay;
		const length = dx * dx + dy * dy;
		const along =
			length === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length));
		least = Math.min(least, Math.hypot(x - ax - along * dx, y - ay - along * dy));
	}
	return least;
}

/** The farthest either line gets from the other. */
function apart(one: readonly number[], other: readonly number[]): number {
	let most = 0;
	for (const [from, to] of [
		[one, other],
		[other, one],
	] as const) {
		for (let i = 0; i + 1 < from.length; i += 2)
			most = Math.max(most, distanceTo(to, from[i] ?? 0, from[i + 1] ?? 0));
	}
	return most;
}

/** A finger's points along a curve, in whole units as the pad takes them, none twice in a row. */
function drawn(at: (t: number) => readonly [number, number], count: number): number[] {
	const points: number[] = [];
	for (let i = 0; i <= count; i++) {
		const [x, y] = at(i / count).map(Math.round) as [number, number];
		if (points[points.length - 2] !== x || points[points.length - 1] !== y) points.push(x, y);
	}
	return points;
}

/** A finger's points along straight lines through `corners`, x then y, about every 3 units. */
function lines(corners: readonly number[]): number[] {
	const points: number[] = [];
	for (let i = 0; i + 3 < corners.length; i += 2) {
		const [ax = 0, ay = 0, bx = 0, by = 0] = corners.slice(i, i + 4);
		const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
		const part = drawn((t) => [ax + (bx - ax) * t, ay + (by - ay) * t], steps);
		points.push(...(points.length > 0 ? part.slice(2) : part));
	}
	return points;
}

describe('a stroke as it ends', () => {
	const strokes = {
		'a big circle': drawn(
			(t) => [256 + 120 * Math.cos(t * 2 * Math.PI), 256 + 120 * Math.sin(t * 2 * Math.PI)],
			120,
		),
		'a slow wave': drawn((t) => [40 + 430 * t, 256 + 60 * Math.sin(t * 10)], 215),
		'a quick small loop': drawn(
			(t) => [100 + 20 * Math.cos(t * 2 * Math.PI), 100 + 20 * Math.sin(t * 2 * Math.PI)],
			36,
		),
		'a square': lines([100, 100, 300, 100, 300, 300, 100, 300, 100, 100]),
		'a zigzag': lines([50, 300, 120, 150, 190, 300, 260, 150, 330, 300]),
	};

	it.each(Object.entries(strokes))('paints %s where it was drawn, once thinned', (_, points) => {
		const live = tracer();
		paintStroke(live.pen, stroke(points));
		const ended = tracer();
		paintStroke(ended.pen, stroke(simplify(points)));
		// A billionth over, for the floating point's rounding.
		expect(apart(live.trace, ended.trace)).toBeLessThanOrEqual(SIMPLIFY_TOLERANCE + 1e-9);
	});
});
