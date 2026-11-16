import { describe, expect, it } from 'vitest';
import { around, createFrameMove, mixRects, type MoveClock, type Rect } from './frameMove';

const MOVE_MS = 700;
const FRAME_MS = 1000 / 60;
/** Quick off the mark and settling gently, as the views' move is. */
const ease = (k: number): number => 1 - (1 - k) ** 3;

/** A clock as the page's would be, its time set by the test. */
function fakeClock(ms = MOVE_MS): MoveClock & { now: number; started: number } {
	let start: number | undefined;
	return {
		now: 0,
		started: 0,
		start() {
			start = this.now;
			this.started++;
		},
		stop() {
			start = undefined;
		},
		progress() {
			if (start === undefined || ms <= 0) return 1;
			return ease(Math.min(1, Math.max(0, (this.now - start) / ms)));
		},
	};
}

const rect = (left: number, top: number, width: number, height: number): Rect => ({
	left,
	top,
	width,
	height,
});

// A computer's screen, and the column beside a table's panel.
const SCREEN = rect(0, 0, 1920, 1080);
const COLUMN = rect(0, 0, 540, 1080);
// A phone's, its strip along the top, the band between the game's buttons, and the box over a sheet.
const PHONE = rect(0, 0, 390, 844);
const STRIP = rect(0, 0, 390, 253);
const BAND = rect(60, 0, 270, 100);
const BOX = rect(12, 12, 366, 480);

const holds = (outer: Rect, inner: Rect): boolean =>
	inner.left >= outer.left - 1e-9 &&
	inner.top >= outer.top - 1e-9 &&
	inner.left + inner.width <= outer.left + outer.width + 1e-9 &&
	inner.top + inner.height <= outer.top + outer.height + 1e-9;

/** Every frame of a move from `from` to `to`, a frame's length apart, and a little past its end. */
function play(from: Rect, to: Rect) {
	const clock = fakeClock();
	const move = createFrameMove(clock);
	move.at(from, false);
	const steps = [];
	for (let now = 0; now <= MOVE_MS + 4 * FRAME_MS; now += FRAME_MS) {
		clock.now = now;
		steps.push({ now, ...move.at(to, false) });
	}
	return steps;
}

/** How many times the canvas took a new size: its drawing buffer made again. */
const remakes = (from: Rect, steps: readonly { canvas: Rect }[]): number => {
	let made = 0;
	let last = from;
	for (const { canvas } of steps) {
		if (canvas.width !== last.width || canvas.height !== last.height) made++;
		last = canvas;
	}
	return made;
};

describe('createFrameMove', () => {
	it('draws in the host as it first is, at once', () => {
		const move = createFrameMove(fakeClock());
		expect(move.at(SCREEN, false)).toEqual({ canvas: SCREEN, frame: SCREEN, moving: false });
		expect(move.at(SCREEN, false)).toEqual({ canvas: SCREEN, frame: SCREEN, moving: false });
	});

	const MOVES: readonly (readonly [string, Rect, Rect])[] = [
		['into the column', SCREEN, COLUMN],
		['out of the column', COLUMN, SCREEN],
		['into the strip', PHONE, STRIP],
		['out of the strip', STRIP, PHONE],
		['from the strip to the band', STRIP, BAND],
		['from the band to the strip', BAND, STRIP],
		["the moment's grow from the band", BAND, PHONE],
		["the moment's shrink to the column", SCREEN, COLUMN],
		['into the box over a sheet', PHONE, BOX],
		['out of the box', BOX, PHONE],
	];

	it.each(MOVES)('makes the canvas once at most, %s', (_name, from, to) => {
		expect(remakes(from, play(from, to))).toBeLessThanOrEqual(1);
	});

	it.each(MOVES)('keeps the picture within the canvas all the way, %s', (_name, from, to) => {
		for (const { canvas, frame } of play(from, to)) expect(holds(canvas, frame)).toBe(true);
	});

	it.each(MOVES)('sets off from the old shape and ends in the new one, %s', (_name, from, to) => {
		const steps = play(from, to);
		expect(steps[0]?.frame).toEqual(from);
		expect(steps[0]?.moving).toBe(true);
		expect(steps.at(-1)).toMatchObject({ canvas: to, frame: to, moving: false });
	});

	it('keeps the larger canvas while the host shrinks, and takes the host as the move ends', () => {
		const steps = play(SCREEN, COLUMN);
		const during = steps.filter(({ moving }) => moving);
		expect(during.at(-1)?.now).toBeGreaterThan(MOVE_MS - 2 * FRAME_MS);
		for (const step of during) expect(step.canvas).toEqual(SCREEN);
		expect(steps.find(({ moving }) => !moving)?.canvas).toEqual(COLUMN);
	});

	it('takes the larger canvas as the picture first grows past the old one, and keeps it', () => {
		const [first, ...rest] = play(COLUMN, SCREEN);
		// The move's first frame draws the old shape, in the canvas it has.
		expect(first).toMatchObject({ canvas: COLUMN, frame: COLUMN });
		for (const { canvas } of rest) expect(canvas).toEqual(SCREEN);
	});

	it('stretched, as on the CPU, takes the canvas along as the picture grows, and the host at the end', () => {
		const clock = fakeClock();
		const move = createFrameMove(clock, true);
		move.at(COLUMN, false);
		const steps = [];
		for (let now = 0; now <= MOVE_MS + FRAME_MS; now += FRAME_MS) {
			clock.now = now;
			steps.push(move.at(SCREEN, false));
		}
		const [first, ...rest] = steps;
		expect(first).toMatchObject({ canvas: COLUMN, frame: COLUMN, moving: true });
		for (const { canvas, frame, moving } of rest) if (moving) expect(canvas).toEqual(frame);
		expect(steps.at(-1)).toMatchObject({ canvas: SCREEN, frame: SCREEN, moving: false });
	});

	it('stretched, keeps the larger canvas as the host shrinks, as it does on the graphics card', () => {
		const clock = fakeClock();
		const move = createFrameMove(clock, true);
		move.at(SCREEN, false);
		clock.now = 300;
		expect(move.at(COLUMN, false).canvas).toEqual(SCREEN);
		clock.now = 400;
		expect(move.at(COLUMN, false)).toMatchObject({ canvas: SCREEN, moving: true });
	});

	it("moves each edge as far as the clock's move has gone, as the page moves what goes along", () => {
		// The column's right edge, as the table's panel's left one, on the same clock.
		for (const { now, frame } of play(SCREEN, COLUMN)) {
			const right = 1920 + (540 - 1920) * ease(Math.min(1, now / MOVE_MS));
			expect(frame.left + frame.width).toBeCloseTo(right, 6);
			expect(frame.top).toBe(0);
			expect(frame.height).toBe(1080);
		}
	});

	it('sets the clock off once a move', () => {
		const clock = fakeClock();
		const move = createFrameMove(clock);
		move.at(SCREEN, false);
		for (let now = 0; now < 2 * MOVE_MS; now += FRAME_MS) {
			clock.now = now;
			move.at(COLUMN, false);
		}
		expect(clock.started).toBe(1);
	});

	it('cuts to the new shape when told to, as for a window resized', () => {
		const move = createFrameMove(fakeClock());
		move.at(SCREEN, false);
		expect(move.at(COLUMN, true)).toEqual({ canvas: COLUMN, frame: COLUMN, moving: false });
	});

	it('cuts where the move takes no time', () => {
		const move = createFrameMove(fakeClock(0));
		move.at(SCREEN, false);
		expect(move.at(COLUMN, false)).toEqual({ canvas: COLUMN, frame: COLUMN, moving: false });
	});

	it('stops a move under way that a cut takes over', () => {
		const clock = fakeClock();
		const move = createFrameMove(clock);
		move.at(SCREEN, false);
		move.at(COLUMN, false);
		clock.now = 100;
		expect(move.at(rect(0, 0, 500, 1000), true).moving).toBe(false);
		expect(clock.progress()).toBe(1);
	});

	it('turns back from where it is when the host changes again on the way', () => {
		const clock = fakeClock();
		const move = createFrameMove(clock);
		move.at(SCREEN, false);
		move.at(COLUMN, false);
		clock.now = 200;
		const before = move.at(COLUMN, false);
		const after = move.at(SCREEN, false);
		expect(after.frame).toEqual(before.frame);
		// The canvas the screen's already: it isn't made again.
		expect(after.canvas).toEqual(SCREEN);
		clock.now = 200 + MOVE_MS;
		expect(move.at(SCREEN, false)).toMatchObject({ frame: SCREEN, moving: false });
	});
});

describe('around', () => {
	it('is the box round both', () => {
		expect(around(BAND, BOX)).toEqual(rect(12, 0, 366, 492));
	});
});

describe('mixRects', () => {
	it('moves each edge straight from one to the other', () => {
		expect(mixRects(SCREEN, COLUMN, 0.5)).toEqual(rect(0, 0, 1230, 1080));
		expect(mixRects(STRIP, BAND, 0.5)).toEqual(rect(30, 0, 330, 176.5));
	});
});
