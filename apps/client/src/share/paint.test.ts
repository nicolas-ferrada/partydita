// The painter, on a pen that records what it's asked: the drawing scaled to its pixels, words in the
// app's type, icons from their paths, pictures cut round and as a cover, and groups moved and scaled.
import { describe, expect, it } from 'vitest';
import { coverOf, fontOf, paint, type Drawing, type Pen, type Picture } from './paint';

/** A pen that records each call and each setting, in order, as a line. */
function recordingPen() {
	const said: string[] = [];
	const gradient = () => ({
		addColorStop: (at: number, color: string) => said.push(`stop ${at} ${color}`),
	});
	const call =
		(name: string) =>
		(...args: unknown[]) => {
			said.push(
				`${name}(${args.map((arg) => (typeof arg === 'object' ? 'obj' : String(arg))).join(', ')})`,
			);
		};
	const pen = new Proxy(
		{
			createLinearGradient: () => gradient(),
			createRadialGradient: () => gradient(),
			measureText: () => ({ width: 0 }),
		} as Record<string | symbol, unknown>,
		{
			get(target, key) {
				if (key in target) return target[key];
				return call(String(key));
			},
			set(_target, key, value) {
				said.push(`${String(key)} = ${typeof value === 'object' ? 'obj' : String(value)}`);
				return true;
			},
		},
	) as unknown as Pen;
	return { pen, said };
}

const path = (d: string) => ({ d }) as unknown as Path2D;

const PHOTO: Picture = {
	source: {} as CanvasImageSource,
	width: 200,
	height: 100,
};

const drawing = (ops: Drawing['ops']): Drawing => ({ width: 360, height: 640, scale: 3, ops });

describe('paint', () => {
	it('scales the drawing to its pixels, and puts the pen back as it was', () => {
		const { pen, said } = recordingPen();
		paint(pen, drawing([]), path);
		expect(said).toEqual(['save()', 'scale(3, 3)', 'restore()']);
	});

	it('writes words in the app’s type, from their middle', () => {
		const { pen, said } = recordingPen();
		paint(
			pen,
			drawing([
				{
					kind: 'text',
					text: 'Ana',
					x: 10,
					y: 20,
					size: 22,
					weight: 900,
					color: '#FFF',
					align: 'left',
				},
			]),
			path,
		);
		expect(said).toContain(`font = ${fontOf(900, 22)}`);
		expect(said).toContain('textBaseline = middle');
		expect(said).toContain('textAlign = left');
		expect(said).toContain('fillText(Ana, 10, 20)');
		expect(fontOf(900, 22)).toMatch(/^900 22px Roboto, /);
	});

	it('fills an icon’s paths, or strokes them round, in its own square scaled to its size', () => {
		const { pen, said } = recordingPen();
		paint(
			pen,
			drawing([
				{
					kind: 'icon',
					paths: ['M0 0'],
					box: [0, 0, 24, 24],
					x: 5,
					y: 6,
					size: 48,
					color: '#FFD166',
				},
				{
					kind: 'icon',
					paths: ['M1 1', 'M2 2'],
					box: [0, 0, 24, 24],
					x: 0,
					y: 0,
					size: 24,
					color: '#1D1440',
					stroke: 2,
				},
			]),
			path,
		);
		expect(said).toContain('translate(5, 6)');
		expect(said).toContain('scale(2, 2)');
		expect(said.filter((line) => line === 'fill(obj)')).toHaveLength(1);
		expect(said.filter((line) => line === 'stroke(obj)')).toHaveLength(2);
		expect(said).toContain('lineCap = round');
	});

	it('cuts a round picture to its circle, and draws it as a cover', () => {
		const { pen, said } = recordingPen();
		paint(
			pen,
			drawing([
				{ kind: 'picture', picture: PHOTO, x: 10, y: 10, width: 40, height: 40, round: true },
			]),
			path,
		);
		expect(said).toContain(`arc(30, 30, 20, 0, ${Math.PI * 2})`);
		expect(said).toContain('clip()');
		expect(said).toContain('drawImage(obj, 50, 0, 100, 100, 10, 10, 40, 40)');
	});

	it('moves and scales what a group draws', () => {
		const { pen, said } = recordingPen();
		paint(
			pen,
			drawing([
				{
					kind: 'group',
					x: 24,
					y: 170,
					scale: 0.5,
					ops: [{ kind: 'circle', x: 1, y: 2, radius: 3, fill: '#FFF' }],
				},
			]),
			path,
		);
		expect(said.slice(2, 6)).toEqual([
			'save()',
			'translate(24, 170)',
			'scale(0.5, 0.5)',
			'beginPath()',
		]);
	});

	it('fills the background top to bottom, and fades a glow out', () => {
		const { pen, said } = recordingPen();
		paint(
			pen,
			drawing([
				{ kind: 'background', fill: { top: '#1D1440', bottom: '#2C1A55' } },
				{
					kind: 'glow',
					x: 180,
					y: 100,
					radius: 270,
					inner: 'rgba(1, 2, 3, 0.3)',
					outer: 'rgba(1, 2, 3, 0)',
				},
			]),
			path,
		);
		expect(said).toEqual([
			'save()',
			'scale(3, 3)',
			'stop 0 #1D1440',
			'stop 1 #2C1A55',
			'fillStyle = obj',
			'fillRect(0, 0, 360, 640)',
			'stop 0 rgba(1, 2, 3, 0.3)',
			'stop 1 rgba(1, 2, 3, 0)',
			'fillStyle = obj',
			'fillRect(0, 0, 360, 640)',
			'restore()',
		]);
	});
});

describe('coverOf', () => {
	it('takes the middle of a picture’s longer side, all of its shorter', () => {
		expect(coverOf({ width: 200, height: 100 }, 1)).toEqual([50, 0, 100, 100]);
		expect(coverOf({ width: 100, height: 300 }, 1)).toEqual([0, 100, 100, 100]);
		expect(coverOf({ width: 300, height: 150 }, 2)).toEqual([0, 0, 300, 150]);
	});
});
