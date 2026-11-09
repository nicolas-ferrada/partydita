import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { createCrowd } from '../avatars/crowd';
import { PLAYER } from '../avatars/design';
import { createPlazaGrid, groundHeight } from '../nav/walkable';
import { OVERVIEW } from '../overview';
import { createRandom } from '../random';
import { applyShot, cameraPosition, type Shot } from '../shot';
import { TABLES, tableOf } from '../tables';
import { createTableVisit } from '../tableVisit';
import { createDirector, type View } from './director';
import { createFollowCamera } from './follow';
import { bandView, besideView, spaceBeside, stripView, type StripShape } from './strip';

const DT = 1 / 60;

/**
 * The strip along the top, or the whole screen beside a game `column` pixels wide, rim included, as
 * the client centers it over a screen: about 60% of its width, leaving each side at least 300 px.
 * The client's rule is its own; these are the widths it gives on these screens.
 */
const shapeOf = (kind: StripShape['kind'], column = 0): StripShape =>
	kind === 'wide' ? { kind } : { kind, column };

/** The plaza's host, in CSS pixels. */
interface Size {
	readonly w: number;
	readonly h: number;
}

/** How long the client's layout takes to shrink the host to the strip or grow it back, in seconds. */
const LAYOUT_TIME = 0.7;

/** The layout's easing, CSS's cubic-bezier(0.3, 0, 0.15, 1): how far along it is at `t`, 0 to 1. */
function layoutEase(t: number): number {
	const curve = (u: number, a: number, b: number): number =>
		3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
	let low = 0;
	let high = 1;
	for (let i = 0; i < 40; i++) {
		const mid = (low + high) / 2;
		if (curve(mid, 0.3, 0.15) < t) low = mid;
		else high = mid;
	}
	return curve((low + high) / 2, 0, 1);
}

// The plaza's camera as the plaza wires it: the follow camera is the plaza view, which the
// director moves from to a table's strip and back, while the host shrinks to the strip and grows
// back.
describe('the plaza view handed to the director', () => {
	for (const [name, width, height, shape, column] of [
		['a phone in portrait', 390, 844, 'wide', 0],
		['a wide PC screen', 1440, 900, 'wide', 0],
		['a wide PC screen with the game centered', 1440, 900, 'beside', 840],
	] as const) {
		it(`moves to a table and back without a jump on ${name}, from where the follow camera looks`, () => {
			const crowd = createCrowd({
				members: [
					{ design: PLAYER, ...PLAYER_START, wanders: false, gait: { speed: 2.6, cadence: 13 } },
				],
				grid: createPlazaGrid(),
				ground: groundHeight,
				random: createRandom(1),
				wander: false,
			});
			const player = crowd.avatars[0];
			if (!player) throw new Error('no player');
			const follow = createFollowCamera();
			let aspect = width / height;
			let plazaShot: Shot | undefined;
			const plazaView: View = (a) => (plazaShot ??= follow.update(0, player, a));
			const director = createDirector(plazaView);
			const visit = createTableVisit(crowd, director, TABLES, plazaView, () => width);
			visit.setShape(shapeOf(shape, column));
			let time = 0;
			const shots: Shot[] = [];
			const run = (seconds: number, aspectAt: (t: number) => number = () => aspect): void => {
				for (let t = 0; t < seconds; t += DT) {
					aspect = aspectAt(t);
					time += DT;
					crowd.step(DT, time);
					plazaShot = follow.update(DT, player, aspect);
					director.step(DT);
					shots.push(director.shot(aspect));
				}
			};
			// The strip along the top, 30% of the height, or the whole screen beside the game.
			const strip: Size =
				shape === 'wide' ? { w: width, h: height * 0.3 } : { w: width, h: height };
			const full: Size = { w: width, h: height };
			/** The host's shape as the layout takes it from `from` to `to`. */
			const resizing =
				(from: Size, to: Size) =>
				(t: number): number => {
					const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
					return (from.w + (to.w - from.w) * k) / (from.h + (to.h - from.h) * k);
				};

			// Off to the front of Twenty-one's table, where the camera no longer looks as the overview.
			const table = tableOf('twentyOne').at;
			crowd.walkTo(0, table.x, table.z + 2);
			run(6);
			const away = shots.at(-1)?.target ?? OVERVIEW.target;
			expect(Math.hypot(away.x - OVERVIEW.target.x, away.z - OVERVIEW.target.z)).toBeGreaterThan(2);

			const before = shots.length;
			visit.sitAt('twentyOne');
			run(2.5, resizing(full, strip));
			expect(director.settled).toBe(true);
			visit.standUp();
			run(2.5, resizing(strip, full));
			expect(director.settled).toBe(true);

			// Never a jump. Each move sets off from where the camera looked: a step of centimetres, where
			// starting from the overview instead would leap the 2 m and more between them. And no frame
			// of either move lurches: the camera's pace changes from one frame to the next by much less
			// than such a leap.
			const where = (i: number) => cameraPosition(shots[i] ?? OVERVIEW);
			const apart = (i: number, j: number): number => {
				const a = where(i);
				const b = where(j);
				return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
			};
			const sat = before + 149;
			expect(apart(before - 1, before)).toBeLessThan(0.15);
			expect(apart(sat, sat + 1)).toBeLessThan(0.15);
			let lurch = 0;
			for (let i = 2; i < shots.length; i++)
				lurch = Math.max(lurch, Math.abs(apart(i - 1, i) - apart(i - 2, i - 1)));
			expect(lurch).toBeLessThan(0.5);
			// And back in the plaza, it looks where the follow camera does.
			const last = shots.at(-1);
			expect(last).toEqual(plazaShot);
		});
	}
});

// A window resized across the client's rule at a table: the game goes from under the strip along
// the top to centered over the plaza, the host growing from the strip to the whole screen on the
// layout's move, while the camera moves from the wide strip's view to the view beside the game, and
// back.
describe('the strip changing shape at a table', () => {
	it.each([
		['a 16:9 window', 1280, 720, 680],
		['a 16:10 window', 1440, 900, 840],
		['a big 16:9 window', 1920, 1080, 1152],
	] as const)('moves between the two strips without a jump on %s', (_, width, height, column) => {
		const crowd = createCrowd({
			members: [
				{ design: PLAYER, ...PLAYER_START, wanders: false, gait: { speed: 2.6, cadence: 13 } },
			],
			grid: createPlazaGrid(),
			ground: groundHeight,
			random: createRandom(1),
			wander: false,
		});
		const plazaView: View = () => OVERVIEW;
		const director = createDirector(plazaView);
		const visit = createTableVisit(crowd, director, TABLES, plazaView, () => width);
		const table = tableOf('impostor');
		const top: Size = { w: width, h: height * 0.3 };
		const full: Size = { w: width, h: height };
		let host = top;
		let time = 0;
		const frames: { shot: Shot; aspect: number; host: Size }[] = [];
		const run = (seconds: number, at: (t: number) => Size = () => host): void => {
			for (let t = 0; t < seconds; t += DT) {
				host = at(t);
				time += DT;
				crowd.step(DT, time);
				director.step(DT);
				const aspect = host.w / host.h;
				frames.push({ shot: director.shot(aspect), aspect, host });
			}
		};
		const resizing =
			(from: Size, to: Size) =>
			(t: number): Size => {
				const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
				return { w: from.w + (to.w - from.w) * k, h: from.h + (to.h - from.h) * k };
			};

		visit.sitAt('impostor', 0);
		run(4);
		expect(director.settled).toBe(true);
		const start = frames.length;
		visit.setShape(shapeOf('beside', column));
		run(3, resizing(top, full));
		expect(director.settled).toBe(true);
		const space = spaceBeside(width, column);
		expect(frames.at(-1)?.shot).toEqual(besideView(table, () => space)(full.w / full.h));
		visit.setShape(shapeOf('wide'));
		run(3, resizing(full, top));
		expect(director.settled).toBe(true);
		expect(frames.at(-1)?.shot).toEqual(stripView(table)(top.w / top.h));

		// Where the player, seated in the middle, shows on the host on each frame, in pixels.
		const seat = table.seats[0];
		if (!seat) throw new Error('no seat');
		const head = new Vector3();
		const camera = new PerspectiveCamera();
		const shown = frames.map(({ shot, aspect, host: { w, h } }) => {
			applyShot(camera, shot, aspect);
			head.set(seat.x, seat.height + 1, seat.z).project(camera);
			return { x: ((head.x + 1) / 2) * w, y: ((1 - head.y) / 2) * h };
		});
		// How wide a view the host shows on each frame, in metres where it aims.
		const across = frames.map(
			({ shot, aspect }) => 2 * shot.dist * Math.tan((shot.fov * Math.PI) / 360) * aspect,
		);
		// Whether every seat at the table, someone seated there, shows on the host on each frame.
		const seen = frames.map(({ shot, aspect }) => {
			applyShot(camera, shot, aspect);
			return table.seats.every(({ x, height, z }) => {
				head.set(x, height + 0.6, z).project(camera);
				return Math.abs(head.x) < 1 && Math.abs(head.y) < 1;
			});
		});
		// How far the player moves on screen from one frame to the next.
		const step = (i: number): { x: number; y: number } => {
			const p = shown[i - 1];
			const q = shown[i];
			return p && q ? { x: q.x - p.x, y: q.y - p.y } : { x: 0, y: 0 };
		};
		let widens = 0;
		let moved = 0;
		let lurch = 0;
		for (let i = start; i < frames.length; i++) {
			const a = across[i - 1] ?? Number.NaN;
			const b = across[i] ?? Number.NaN;
			widens = Math.max(widens, Math.abs(Math.log(b / a)));
			const now = step(i);
			const before = step(i - 1);
			moved = Math.max(moved, Math.hypot(now.x, now.y));
			lurch = Math.max(lurch, Math.hypot(now.x - before.x, now.y - before.y));
		}
		// What the player sees, rather than where the camera stands: a refit keeps the width it shows
		// by opening its field of view, then by stepping back, so the camera changes pace where the
		// picture doesn't. A cut would halve the view in one frame, about 0.64 of its log, and leap
		// the player across the strip: here the view changes by a few percent a frame, fastest as the
		// host's shape does, and the player's pace on screen by a few pixels. Nobody seated at the
		// table is ever cut off on the way.
		expect(widens).toBeLessThan(0.1);
		expect(moved).toBeLessThan(Math.min(width, height) / 12);
		expect(lurch).toBeLessThan(Math.min(width, height) / 60);
		for (let i = start; i < frames.length; i++) expect(seen[i], `frame ${i - start}`).toBe(true);
	});
});

// A game needing the screen's height on a phone: at its table, the client shrinks the strip along
// the top to a slim band, as wide as the screen less a side for the screen's buttons on each, on the
// layout's move, while the camera moves from the strip's view to the band's, and back as the game
// lets go.
describe('the strip shrinking to the band at a table', () => {
	it.each([
		['a phone in portrait', 390, 844, 'tutti'],
		['a small phone in portrait', 360, 640, 'tutti'],
		['a phone turned sideways', 844, 390, 'tutti'],
		['a phone in portrait, at a table of six', 390, 844, 'impostor'],
		['a small phone, at a table of six', 360, 640, 'impostor'],
	] as const)(
		'moves between the strip and the band without a jump on %s',
		(_, width, height, id) => {
			const crowd = createCrowd({
				members: [
					{ design: PLAYER, ...PLAYER_START, wanders: false, gait: { speed: 2.6, cadence: 13 } },
				],
				grid: createPlazaGrid(),
				ground: groundHeight,
				random: createRandom(1),
				wander: false,
			});
			const plazaView: View = () => OVERVIEW;
			const director = createDirector(plazaView);
			const visit = createTableVisit(crowd, director, TABLES, plazaView, () => width);
			const table = tableOf(id);
			const strip: Size = { w: width, h: height * 0.3 };
			const band: Size = { w: width - 120, h: 100 };
			let host = strip;
			let time = 0;
			const frames: { shot: Shot; aspect: number; host: Size }[] = [];
			const run = (seconds: number, at: (t: number) => Size = () => host): void => {
				for (let t = 0; t < seconds; t += DT) {
					host = at(t);
					time += DT;
					crowd.step(DT, time);
					director.step(DT);
					const aspect = host.w / host.h;
					frames.push({ shot: director.shot(aspect), aspect, host });
				}
			};
			const resizing =
				(from: Size, to: Size) =>
				(t: number): Size => {
					const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
					return { w: from.w + (to.w - from.w) * k, h: from.h + (to.h - from.h) * k };
				};

			visit.sitAt(id, 0);
			run(4);
			expect(director.settled).toBe(true);
			const start = frames.length;
			visit.setShape({ kind: 'band' });
			run(3, resizing(strip, band));
			expect(director.settled).toBe(true);
			expect(frames.at(-1)?.shot).toEqual(bandView(table)(band.w / band.h));
			visit.setShape({ kind: 'wide' });
			run(3, resizing(band, strip));
			expect(director.settled).toBe(true);
			expect(frames.at(-1)?.shot).toEqual(stripView(table)(strip.w / strip.h));

			const camera = new PerspectiveCamera();
			const head = new Vector3();
			// Where each seat's sitter shows on the host on each frame, in pixels, and whether they all do.
			const shown = frames.map(({ shot, aspect, host: { w, h } }) => {
				applyShot(camera, shot, aspect);
				return table.seats.map(({ x, height: y, z }) => {
					head.set(x, y + 0.6, z).project(camera);
					return {
						x: ((head.x + 1) / 2) * w,
						y: ((1 - head.y) / 2) * h,
						in: Math.abs(head.x) < 1 && Math.abs(head.y) < 1,
					};
				});
			});
			// How wide a view the host shows on each frame, in metres where it aims.
			const across = frames.map(
				({ shot, aspect }) => 2 * shot.dist * Math.tan((shot.fov * Math.PI) / 360) * aspect,
			);
			let widens = 0;
			let moved = 0;
			let lurch = 0;
			for (let i = start; i < frames.length; i++) {
				const a = across[i - 1] ?? Number.NaN;
				const b = across[i] ?? Number.NaN;
				widens = Math.max(widens, Math.abs(Math.log(b / a)));
				for (const [seat, now] of (shown[i] ?? []).entries()) {
					const p = shown[i - 1]?.[seat];
					const q = shown[i - 2]?.[seat];
					if (!p || !q) continue;
					const step = { x: now.x - p.x, y: now.y - p.y };
					const before = { x: p.x - q.x, y: p.y - q.y };
					moved = Math.max(moved, Math.hypot(step.x, step.y));
					lurch = Math.max(lurch, Math.hypot(step.x - before.x, step.y - before.y));
				}
				expect(
					shown[i]?.every((seat) => seat.in),
					`frame ${i - start}`,
				).toBe(true);
			}
			// The view changes by a few percent a frame, and each sitter on screen by a few pixels, their
			// pace by less: a cut would halve the view, or double it, in one frame, and leap them across
			// the band. Nobody seated at the table is ever cut off on the way.
			expect(widens).toBeLessThan(0.1);
			expect(moved).toBeLessThan(Math.min(width, height) / 12);
			expect(lurch).toBeLessThan(Math.min(width, height) / 60);
		},
	);
});
