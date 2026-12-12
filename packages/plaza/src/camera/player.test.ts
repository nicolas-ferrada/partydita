// The camera in close on the player, as while they change their character beside a computer's
// panel: where they show, whole, in the part of the screen nothing covers; from the plaza view's
// angle; the move in from the plaza view and back out, with no jump, only ever closer on the way in
// and further on the way out, the player on screen all along; and who stands in its way.
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { BODY_RADIUS } from '../avatars/body';
import { BOUNDS, createPlazaGrid, groundHeight } from '../nav/walkable';
import { applyShot, cameraPosition, type Point, type Shot } from '../shot';
import { createDirector, type View } from './director';
import { followFraming, followShot, type Spot } from './frame';
import { AIM, BEFORE, playerView, standsBefore, TO_CAMERA, type PlayerCovers } from './player';

/** A computer's screens, in CSS pixels: a Discord window's the narrowest, a big screen's the widest. */
const SCREENS = [
	{ w: 960, h: 520 },
	{ w: 1000, h: 600 },
	{ w: 1280, h: 720 },
	{ w: 1280, h: 800 },
	{ w: 1440, h: 900 },
	{ w: 1920, h: 1080 },
];

/**
 * What covers a computer's plaza while "Your character" shows, in CSS pixels: the row of the room's
 * chip and the gear at the top, the dock and Play at the foot, and the panel at the right with its
 * gap from the screen's edge.
 */
const TOP = 64;
const FOOT = 88;
const PANEL = 464;

/** The crown of the tallest hat anyone wears, a top hat, over the feet, in metres. */
const CROWN = 1.27;

/** Where (x, y, z) shows on a screen `w` × `h` CSS pixels framed by `shot`, from its top left. */
function pixelOf(shot: Shot, w: number, h: number, { x, y, z }: Point): { x: number; y: number } {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, w / h);
	const p = new Vector3(x, y, z).project(camera);
	return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
}

/** Spots on free ground all over the walkable plaza, a metre or so apart. */
function walkableSpots(): Spot[] {
	const grid = createPlazaGrid();
	const spots: Spot[] = [];
	for (let x = BOUNDS.x0; x <= BOUNDS.x1; x += 1.3)
		for (let z = BOUNDS.z0; z <= BOUNDS.z1; z += 1.3) if (grid.isFree(x, z)) spots.push({ x, z });
	return spots;
}

/** The player standing at `spot`, on the ground there. */
const standing = ({ x, z }: Spot): Point => ({ x, y: groundHeight(x, z), z });

/** What covers a screen `w` × `h`, as the shares the close-up takes. */
const coversOn = (w: number, h: number): PlayerCovers => ({
	top: TOP / h,
	bottom: FOOT / h,
	right: PANEL / w,
});

/** The points that bound an avatar standing at `at`, in a top hat, its arms out, as seen across. */
function outline(shot: Shot, at: Point): Point[] {
	const camera = cameraPosition(shot);
	const length = Math.hypot(camera.x - at.x, camera.z - at.z);
	// Across the screen, on the ground.
	const side = { x: (camera.z - at.z) / length, z: -(camera.x - at.x) / length };
	const reach = BODY_RADIUS + 0.2;
	return [
		at,
		{ ...at, y: at.y + CROWN },
		{ x: at.x + side.x * reach, y: at.y + 0.4, z: at.z + side.z * reach },
		{ x: at.x - side.x * reach, y: at.y + 0.4, z: at.z - side.z * reach },
	];
}

describe('playerView', () => {
	it('frames the player whole, in the middle of the part the panel and the rows leave', () => {
		for (const { w, h } of SCREENS)
			for (const spot of [PLAYER_START, ...walkableSpots()]) {
				const at = standing(spot);
				const shot = playerView(
					() => at,
					() => coversOn(w, h),
				)(w / h);
				// The part nothing covers.
				const part = { left: 0, right: w - PANEL, top: TOP, bottom: h - FOOT };
				const middle = pixelOf(shot, w, h, { ...at, y: at.y + AIM });
				expect(middle.x).toBeCloseTo((part.left + part.right) / 2, 6);
				expect(middle.y).toBeCloseTo((part.top + part.bottom) / 2, 6);
				const points = outline(shot, at).map((point) => pixelOf(shot, w, h, point));
				const xs = points.map((p) => p.x);
				const ys = points.map((p) => p.y);
				// Whole within it, with room to spare.
				const spare = 0.1 * (part.bottom - part.top);
				expect(Math.min(...xs)).toBeGreaterThan(part.left + spare);
				expect(Math.max(...xs)).toBeLessThan(part.right - spare);
				expect(Math.min(...ys)).toBeGreaterThan(part.top + spare);
				expect(Math.max(...ys)).toBeLessThan(part.bottom - spare);
				// And big: in a top hat, from its feet to its crown, over a third of the part's height.
				const tall = (Math.max(...ys) - Math.min(...ys)) / (part.bottom - part.top);
				expect(tall).toBeGreaterThan(0.33);
				expect(tall).toBeLessThan(0.5);
			}
	});

	it('frames the player whole in a phone’s box over a sheet, under the row over its top', () => {
		// The box on phones 348, 375 and 390 px wide, from its least height to a tall one, and the row
		// of the room's chip and the gear over its top; nothing at its foot or its right.
		const row = 44;
		for (const w of [324, 351, 366])
			for (const h of [164, 220, 320, 480])
				for (const spot of [PLAYER_START, ...walkableSpots()]) {
					const at = standing(spot);
					const shot = playerView(
						() => at,
						() => ({ top: row / h, bottom: 0, right: 0 }),
					)(w / h);
					const part = { left: 0, right: w, top: row, bottom: h };
					const middle = pixelOf(shot, w, h, { ...at, y: at.y + AIM });
					expect(middle.x).toBeCloseTo(w / 2, 6);
					expect(middle.y).toBeCloseTo((part.top + part.bottom) / 2, 6);
					const points = outline(shot, at).map((point) => pixelOf(shot, w, h, point));
					const xs = points.map((p) => p.x);
					const ys = points.map((p) => p.y);
					const spare = 0.1 * (part.bottom - part.top);
					expect(Math.min(...xs)).toBeGreaterThan(part.left + spare);
					expect(Math.max(...xs)).toBeLessThan(part.right - spare);
					expect(Math.min(...ys)).toBeGreaterThan(part.top + spare);
					expect(Math.max(...ys)).toBeLessThan(part.bottom - spare);
					const tall = (Math.max(...ys) - Math.min(...ys)) / (part.bottom - part.top);
					expect(tall).toBeGreaterThan(0.33);
				}
	});

	it('looks from the plaza view’s angle, so that the camera moves straight in', () => {
		for (const { w, h } of SCREENS) {
			const shot = playerView(
				() => standing(PLAYER_START),
				() => coversOn(w, h),
			)(w / h);
			const plaza = followFraming(w / h);
			expect(shot.az).toBe(plaza.az);
			expect(shot.el).toBe(plaza.el);
		}
	});

	it('frames them in the middle of the screen when nothing covers it', () => {
		const shot = playerView(
			() => standing(PLAYER_START),
			() => ({ top: 0, bottom: 0, right: 0 }),
		)(16 / 9);
		expect(shot.shift[0]).toBeCloseTo(0, 9);
		expect(shot.shift[1]).toBeCloseTo(0, 9);
	});

	it('follows them, and what covers the screen, as they change', () => {
		let at = standing(PLAYER_START);
		let covers = coversOn(1280, 720);
		const view = playerView(
			() => at,
			() => covers,
		);
		const before = view(16 / 9);
		at = standing({ x: PLAYER_START.x + 2, z: PLAYER_START.z - 1 });
		covers = { ...covers, right: 0 };
		const after = view(16 / 9);
		expect(after.target).toEqual({ x: at.x, y: at.y + AIM, z: at.z });
		expect(before.shift[0]).toBeLessThan(0);
		expect(after.shift[0]).toBeCloseTo(0, 9);
	});

	it('moves in from the plaza view, and back, with the player on screen and no jump', () => {
		const [w, h] = [1280, 720];
		const aspect = w / h;
		for (const spot of [PLAYER_START, ...walkableSpots()]) {
			const at = standing(spot);
			const plaza: View = (shape) => followShot(at, shape, TOP / h, FOOT / h);
			const close = playerView(
				() => at,
				() => coversOn(w, h),
			);
			const director = createDirector(plaza);
			// How far the camera stands from the player, and where they show, on every frame.
			const frames = (): { far: number; at: { x: number; y: number } }[] => {
				const seen = [];
				for (let i = 0; i < 180; i++) {
					director.step(1 / 60);
					const shot = director.shot(aspect);
					const camera = cameraPosition(shot);
					seen.push({
						far: Math.hypot(camera.x - at.x, camera.y - at.y, camera.z - at.z),
						at: pixelOf(shot, w, h, { ...at, y: at.y + AIM }),
					});
				}
				return seen;
			};
			const steps = (seen: { at: { x: number; y: number } }[]) =>
				seen.slice(1).map((now, i) => {
					const was = seen[i]?.at ?? now.at;
					return Math.hypot(now.at.x - was.x, now.at.y - was.y);
				});
			director.go(close);
			const going = frames();
			expect(director.settled).toBe(true);
			director.go(plaza);
			const coming = frames();
			expect(director.settled).toBe(true);
			for (const [seen, closer] of [
				[going, true],
				[coming, false],
			] as const) {
				for (const [i, now] of seen.entries()) {
					// On screen, between the rows; the panel is over them only as it opens and closes.
					expect(now.at.x).toBeGreaterThan(0);
					expect(now.at.x).toBeLessThan(w);
					expect(now.at.y).toBeGreaterThan(TOP);
					expect(now.at.y).toBeLessThan(h - FOOT);
					const was = seen[i - 1];
					if (was)
						expect(closer ? now.far <= was.far + 1e-9 : now.far >= was.far - 1e-9).toBe(true);
				}
				// No jump: no frame moves them a tenth of the screen.
				expect(Math.max(...steps(seen))).toBeLessThan(w / 10);
			}
		}
	});
});

describe('standsBefore', () => {
	const at = standing(PLAYER_START);
	const camera = cameraPosition(
		playerView(
			() => at,
			() => coversOn(1280, 720),
		)(16 / 9),
	);
	const length = Math.hypot(camera.x - at.x, camera.z - at.z);
	const toward = { x: (camera.x - at.x) / length, z: (camera.z - at.z) / length };
	/** Who stands `ahead` metres toward the camera from the player, and `aside` across. */
	const there = (ahead: number, aside: number): Spot => ({
		x: at.x + toward.x * ahead - toward.z * aside,
		z: at.z + toward.z * ahead + toward.x * aside,
	});

	it('names who stands a step or more before the player, in the camera’s way', () => {
		// Right before them, a few steps before them, and half a body to a side before them.
		for (const [ahead, aside] of [
			[0.8, 0],
			[3, 0.4],
			[1.5, -2 * BODY_RADIUS + 0.05],
		] as const)
			expect(standsBefore(at, there(ahead, aside), camera)).toBe(true);
	});

	it('names who stands more than halfway to the camera, to a side too', () => {
		expect(standsBefore(at, there(length * 0.6, 2), camera)).toBe(true);
		expect(standsBefore(at, there(length * 0.6, -3), camera)).toBe(true);
	});

	it('leaves friends before them but to a side in view, and whoever is beside or behind', () => {
		// Before them but clear of the camera's line to them, as friends gathered round.
		for (const [ahead, aside] of [
			[1.5, -2],
			[1, 1.2],
			[2, 2 * BODY_RADIUS + 0.05],
		] as const)
			expect(standsBefore(at, there(ahead, aside), camera)).toBe(false);
		// Beside them, touching, and behind them.
		for (const [ahead, aside] of [
			[BEFORE - 0.05, 0.85],
			[0, -0.85],
			[-1, 0],
			[-3, 1],
		] as const)
			expect(standsBefore(at, there(ahead, aside), camera)).toBe(false);
		expect(standsBefore(at, at, camera)).toBe(false);
	});

	it('names nobody with the camera right over the player', () => {
		expect(standsBefore(at, there(1, 0), at)).toBe(false);
	});
});

describe('TO_CAMERA', () => {
	it('turns the player to face the camera, from wherever it frames them', () => {
		const at = standing(PLAYER_START);
		const camera = cameraPosition(
			playerView(
				() => at,
				() => coversOn(1280, 720),
			)(16 / 9),
		);
		const toward = Math.hypot(camera.x - at.x, camera.z - at.z);
		// 0 faces +z, and the angle turns toward +x.
		const faces = { x: Math.sin(TO_CAMERA), z: Math.cos(TO_CAMERA) };
		const facing = (faces.x * (camera.x - at.x) + faces.z * (camera.z - at.z)) / toward;
		expect(facing).toBeCloseTo(1, 9);
	});
});
