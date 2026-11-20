import { describe, expect, it } from 'vitest';
import { cameraPosition, fit, shotFrom, type Point, type Shot } from '../shot';
import { createDirector, type Director, type View } from './director';

const DT = 1 / 60;

const wide: View = (aspect) =>
	fit(shotFrom({ x: -2.6, y: 6.8, z: 9.2 }, { x: -1, y: 0.8, z: -4 }, 44), 1.6, aspect, 70);
const close: View = (aspect) =>
	fit(
		{ az: 20, el: 16, dist: 8.4, fov: 11.6, target: { x: -6, y: 0.8, z: -3 }, shift: [0, -0.3] },
		1440 / 260,
		aspect,
		30,
	);
const side: View = () => ({
	az: 120,
	el: 30,
	dist: 6,
	fov: 40,
	target: { x: 2, y: 0.5, z: 3 },
	shift: [0, 0],
});

const gap = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** How far the camera stands in one view from where it stands in the other: about 11 metres. */
const WAY = gap(cameraPosition(wide(1.6)), cameraPosition(close(1.6)));

/** Where the camera stands on each frame for `frames` frames, on a canvas of `aspect`. */
function film(director: Director, frames: number, aspect = 1.6): Shot[] {
	const shots: Shot[] = [];
	for (let i = 0; i < frames; i++) {
		director.step(DT);
		shots.push(director.shot(aspect));
	}
	return shots;
}

/** The furthest the camera moves in one frame, and how much its field of view changes. */
function largestStep(shots: readonly Shot[]): { move: number; fov: number } {
	let move = 0;
	let fov = 0;
	for (let i = 1; i < shots.length; i++) {
		const a = shots[i - 1];
		const b = shots[i];
		if (!a || !b) continue;
		move = Math.max(move, gap(cameraPosition(a), cameraPosition(b)));
		fov = Math.max(fov, Math.abs(a.fov - b.fov));
	}
	return { move, fov };
}

describe('createDirector', () => {
	it('frames its first view, settled', () => {
		const director = createDirector(wide);
		expect(director.settled).toBe(true);
		expect(director.view).toBe(wide);
		expect(director.shot(1.6)).toEqual(wide(1.6));
	});

	it('moves to a new view without a cut, and settles there', () => {
		const director = createDirector(wide);
		const before = director.shot(1.6);
		director.go(close);
		expect(director.view).toBe(close);
		expect(director.settled).toBe(false);
		// Nothing moves until time goes by.
		expect(director.shot(1.6)).toEqual(before);
		const shots = [before, ...film(director, 180)];
		const { move, fov } = largestStep(shots);
		// A cut would take the whole way in one frame.
		expect(move).toBeLessThan(WAY / 12);
		expect(fov).toBeLessThan(Math.abs(wide(1.6).fov - close(1.6).fov) / 12);
		expect(director.settled).toBe(true);
		expect(director.shot(1.6)).toEqual(close(1.6));
	});

	it('moves along a move timed on another clock, never back, and arrives as it says', () => {
		const director = createDirector(wide);
		const before = director.shot(1.6);
		director.go(close);
		director.pace(0);
		expect(director.shot(1.6)).toEqual(before);
		director.pace(0.4);
		const along = director.shot(1.6);
		expect(gap(cameraPosition(along), cameraPosition(before))).toBeGreaterThan(0);
		// Told less, it stays where it is.
		director.pace(0.2);
		expect(director.shot(1.6)).toEqual(along);
		expect(director.settled).toBe(false);
		director.pace(1);
		expect(director.settled).toBe(true);
		expect(director.shot(1.6)).toEqual(close(1.6));
		// Settled, it's told nothing more.
		director.pace(0.5);
		expect(director.shot(1.6)).toEqual(close(1.6));
	});

	it('is nearly there within a second', () => {
		const director = createDirector(wide);
		director.go(close);
		const shots = film(director, 60);
		const end = cameraPosition(close(1.6));
		const start = cameraPosition(wide(1.6));
		const last = shots.at(-1);
		if (!last) throw new Error('no frames');
		expect(gap(cameraPosition(last), end)).toBeLessThan(0.1 * gap(start, end));
	});

	it('turns back half way through a move from where the camera is', () => {
		const director = createDirector(wide);
		director.go(close);
		const there = film(director, 15);
		director.go(wide);
		const back = film(director, 180);
		const { move } = largestStep([...there, ...back]);
		expect(move).toBeLessThan(WAY / 12);
		expect(director.shot(1.6)).toEqual(wide(1.6));
	});

	it('goes on to a third view half way through a move, still without a cut', () => {
		const director = createDirector(wide);
		director.go(close);
		const first = film(director, 10);
		director.go(side);
		const second = film(director, 10);
		director.go(wide);
		const third = film(director, 240);
		expect(largestStep([...first, ...second, ...third]).move).toBeLessThan(WAY / 12);
		expect(director.settled).toBe(true);
	});

	it("refits both ends of a move to the canvas's shape as it changes", () => {
		const director = createDirector(wide);
		director.go(close);
		film(director, 10);
		// A strip's canvas is much wider than the screen it shrank from.
		const narrow = director.shot(0.5);
		const strip = director.shot(5);
		expect(narrow.fov).toBeGreaterThan(strip.fov);
		film(director, 240);
		expect(director.shot(0.5)).toEqual(close(0.5));
	});

	it('sets off from the shot it frames now, held as the canvas changes shape, given its shape', () => {
		const director = createDirector(close);
		const strip = director.shot(5);
		director.go(side, 5);
		// The canvas grows to a screen's shape as the move starts: the camera stays where it was,
		// rather than refit the strip's view to it, which would step it back.
		expect(director.shot(0.5)).toEqual(strip);
		const shots = [strip, ...film(director, 180, 0.5)];
		expect(largestStep(shots).move).toBeLessThan(
			gap(cameraPosition(strip), cameraPosition(side(0.5))) / 12,
		);
		expect(director.shot(0.5)).toEqual(side(0.5));
	});

	it('holds where it is half way through a move too, given its shape', () => {
		const director = createDirector(wide);
		director.go(close);
		film(director, 10);
		const there = director.shot(1.6);
		director.go(side, 1.6);
		expect(director.shot(0.8)).toEqual(there);
	});

	it('stays where it is when sent to the view it frames', () => {
		const director = createDirector(wide);
		director.go(wide);
		expect(director.settled).toBe(true);
	});

	it('moves from where it set off to its view framed for the shape the canvas moves to', () => {
		const director = createDirector(wide);
		const shots = [director.shot(1.6)];
		// The camera sets off for the table as the canvas does for a column's shape, narrowing.
		director.go(close);
		for (let i = 1; i <= 30; i++) {
			director.step(DT);
			const aspect = 1.6 - (1.1 * i) / 30;
			shots.push(director.shot(aspect, 0.5));
			// Whatever shape the canvas has on the way, the same point of the move frames the same
			// shot, rather than both views refit to that shape, which turned the camera round halfway
			// as the column narrowed.
			if (i === 10) expect(director.shot(0.8, 0.5)).toEqual(shots[i]);
		}
		// Once the canvas has its shape, the camera goes on from where it is, without a step.
		shots.push(...film(director, 10, 0.5));
		const end = close(0.5);
		const way = gap(cameraPosition(wide(1.6)), cameraPosition(end));
		expect(largestStep(shots).move).toBeLessThan(way / 10);
		// Nearer its end's distance and field of view on every frame: it never turns round.
		const [first, ...rest] = shots;
		let last = first;
		for (const shot of rest) {
			if (!last) break;
			expect(Math.abs(shot.dist - end.dist)).toBeLessThanOrEqual(Math.abs(last.dist - end.dist));
			expect(Math.abs(shot.fov - end.fov)).toBeLessThanOrEqual(Math.abs(last.fov - end.fov));
			last = shot;
		}
		film(director, 240, 0.5);
		expect(director.shot(0.5)).toEqual(close(0.5));
	});

	it('turns back from the shot it framed last, sent back halfway while it aimed ahead', () => {
		const director = createDirector(wide);
		director.go(close);
		let last = director.shot(1.6, 0.5);
		for (let i = 1; i <= 10; i++) {
			director.step(DT);
			last = director.shot(1.6 - (1.1 * i) / 30, 0.5);
		}
		// The player gets up before the camera arrived: the canvas turns back to the screen's shape.
		director.go(wide);
		expect(director.shot(1.6 - 1.1 / 3, 1.6)).toEqual(last);
	});

	it('sets off from the shot it framed last, given the canvas’s shape, the canvas moving or not', () => {
		const director = createDirector(wide);
		director.go(close);
		film(director, 10);
		const framed = director.shot(1.2, 0.5);
		director.go(side, 1.2);
		expect(director.shot(1.2)).toEqual(framed);
	});

	describe('with less motion', () => {
		it('arrives at a new view at once', () => {
			const director = createDirector(wide, () => true);
			director.go(close);
			expect(director.view).toBe(close);
			expect(director.settled).toBe(true);
			expect(director.shot(1.6)).toEqual(close(1.6));
			// And stays there, on a canvas of any shape.
			film(director, 30);
			expect(director.shot(5)).toEqual(close(5));
		});

		it('arrives at once given the canvas’s shape too, refit to the shape it takes', () => {
			const director = createDirector(close, () => true);
			director.go(side, 5);
			expect(director.settled).toBe(true);
			expect(director.shot(0.5)).toEqual(side(0.5));
		});

		it('arrives at once from half way through a move made with more motion', () => {
			let less = false;
			const director = createDirector(wide, () => less);
			director.go(close);
			film(director, 10);
			less = true;
			director.go(side);
			expect(director.settled).toBe(true);
			expect(director.shot(1.6)).toEqual(side(1.6));
		});

		it('moves again once the player no longer asks for less motion', () => {
			let less = true;
			const director = createDirector(wide, () => less);
			director.go(close);
			less = false;
			director.go(wide);
			expect(director.settled).toBe(false);
			expect(director.shot(1.6)).toEqual(close(1.6));
		});
	});
});
