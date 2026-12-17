import { describe, expect, it } from 'vitest';
import { INKS, PAPER, SIDE, type Stroke, THICKNESSES } from './drawing';
import { type Pen, paintDrawing, paintStroke } from './paint';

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
		quadraticCurveTo: note('quadraticCurveTo'),
		arc: note('arc'),
		fill: note('fill'),
		stroke: note('stroke'),
		fillRect: note('fillRect'),
	} satisfies Pen;
	return { pen, calls };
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

	it('runs a line through its points’ midpoints, ending on the last point', () => {
		const { pen, calls } = recorder();
		paintStroke(pen, stroke([0, 0, 10, 0, 10, 10, 20, 10]));
		expect(pen.strokeStyle).toBe(INKS[2].color);
		expect(pen.lineWidth).toBe(THICKNESSES[2].units);
		expect(pen.lineCap).toBe('round');
		expect(calls).toEqual([
			'beginPath()',
			'moveTo(0,0)',
			'quadraticCurveTo(10,0,10,5)',
			'quadraticCurveTo(10,10,15,10)',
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
		paintDrawing(pen, [stroke([1, 1])]);
		expect(calls[0]).toBe(`fillRect(0,0,${SIDE},${SIDE})`);
		expect(calls).toContain('fill()');
	});
});
