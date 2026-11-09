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
