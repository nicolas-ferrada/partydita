import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { NAME_HEIGHT } from '../avatars/body';
import { createCrowd } from '../avatars/crowd';
import { PLAYER } from '../avatars/design';
import { createPlazaGrid, groundHeight } from '../nav/walkable';
import { createRandom } from '../random';
import { applyShot, cameraPosition, type Point, type Shot } from '../shot';
import { tableOf } from '../tables';
import { createTableVisit } from '../tableVisit';
import { closeUpView, RAISE } from './closeUp';
import { createDirector, type View } from './director';
import { stripView, tallView } from './strip';

const DT = 1 / 60;

/** The plaza's host, in CSS pixels. */
interface Size {
	readonly w: number;
	readonly h: number;
}
const TABLE = tableOf('impostor');
const GAIT = { speed: 2.6, cadence: 13 };

/** Where `point` shows on a canvas of `aspect` framed by `shot`, from -1 to 1 each way. */
function onScreen(shot: Shot, aspect: number, point: Point): { x: number; y: number } {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, aspect);
	const { x, y } = new Vector3(point.x, point.y, point.z).project(camera);
	return { x, y };
}

const SCREENS = [
	['a phone in portrait', 390 / 844],
	['a phone turned sideways', 844 / 390],
	['a PC', 1440 / 900],
] as const;

describe('closeUpView', () => {
	it.each(SCREENS)(
		'frames someone seated at the table whole, with their name, above the lower third, on %s',
		(_, aspect) => {
			const seat = TABLE.seats[0];
			if (!seat) throw new Error('no seat');
			const at = { x: seat.x, y: seat.height, z: seat.z };
			const shot = closeUpView(TABLE, () => at)(aspect);
			const middle = onScreen(shot, aspect, { ...at, y: at.y + 0.7 });
			expect(middle.x).toBeCloseTo(0, 5);
			expect(middle.y).toBeCloseTo(RAISE, 5);
			// Their name over them shows under the top, and their feet over the lower third, where the
			// words go.
			expect(onScreen(shot, aspect, { ...at, y: at.y + NAME_HEIGHT + 0.1 }).y).toBeLessThan(0.95);
			expect(onScreen(shot, aspect, at).y).toBeGreaterThan(-1 / 3);
			// As wide as they are with their arms out, across the camera's view.
			const across = {
				x: Math.sin((shot.az * Math.PI) / 180),
				z: -Math.cos((shot.az * Math.PI) / 180),
			};
			for (const side of [-0.75, 0.75]) {
				const edge = { x: at.x + across.x * side, y: at.y + 0.5, z: at.z + across.z * side };
				expect(Math.abs(onScreen(shot, aspect, edge).x)).toBeLessThan(1);
			}
		},
	);

	it('follows them as they move, holds where they were last once they go, and with nobody, the table', () => {
		let at: Point | null = null;
		const view = closeUpView(TABLE, () => at);
		const aimedAt = (): Point => view(1.6).target;
		expect(aimedAt()).toEqual({ x: TABLE.strip.target.x, y: 0.7, z: TABLE.strip.target.z });
		at = { x: -6, y: 0.5, z: -1 };
		expect(aimedAt()).toEqual({ x: -6, y: 1.2, z: -1 });
		at = null;
		expect(aimedAt()).toEqual({ x: -6, y: 1.2, z: -1 });
	});
});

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

/** How long the client's layout takes to grow the strip to the whole screen and back, in seconds. */
const LAYOUT_TIME = 0.7;

const gap = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// The moment as the plaza plays it: at the table, the camera moves in on someone seated there while
// the client grows the strip to the whole screen, holds, and moves back out as it shrinks back.
describe('the close-up handed to the director, with the host growing and shrinking', () => {
	it.each([
		['a phone in portrait', 390, 844, 'wide'],
		['a PC', 1440, 900, 'wide'],
		['a PC with the strip on its side', 1440, 900, 'tall'],
		['a 16:9 PC with the strip on its side', 1280, 720, 'tall'],
	] as const)(
		'moves in and back out without a jump or a lurch on %s',
		(_, width, height, shape) => {
			const crowd = createCrowd({
				members: [
					{ design: PLAYER, ...PLAYER_START, wanders: false, gait: GAIT },
					{
						design: PLAYER,
						x: TABLE.at.x,
						z: TABLE.at.z + 3,
						facing: 0,
						wanders: false,
						gait: GAIT,
					},
				],
				grid: createPlazaGrid(),
				ground: groundHeight,
				random: createRandom(1),
				wander: false,
			});
			const seat = TABLE.seats[1];
			if (!seat) throw new Error('no seat');
			// Whom the camera moves in on: already in their seat.
			crowd.place(1, seat.x, seat.z, seat);
			const them = crowd.find(1);
			if (!them) throw new Error('no member');
			const plazaView: View = () => ({
				az: 90,
				el: 30,
				dist: 15,
				fov: 44,
				target: { x: 0, y: 0, z: 0 },
				shift: [0, 0],
			});
			const director = createDirector(plazaView);
			const visit = createTableVisit(crowd, director, [TABLE], plazaView);
			visit.setShape(shape);
			// The strip along the top, 30% of the height, or along the side, 40% of the width.
			const strip: Size =
				shape === 'wide' ? { w: width, h: height * 0.3 } : { w: width * 0.4, h: height };
			const full: Size = { w: width, h: height };
			let aspect = strip.w / strip.h;
			let time = 0;
			const shots: Shot[] = [];
			const run = (seconds: number, host: (t: number) => number = () => aspect): void => {
				for (let t = 0; t < seconds; t += DT) {
					aspect = host(t);
					time += DT;
					crowd.step(DT, time);
					director.step(DT);
					shots.push(director.shot(aspect));
				}
			};
			/** The host's shape as the layout takes it from `from` to `to`. */
			const resizing =
				(from: Size, to: Size) =>
				(t: number): number => {
					const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
					return (from.w + (to.w - from.w) * k) / (from.h + (to.h - from.h) * k);
				};

			visit.sitAt('impostor', 0);
			run(3);
			expect(director.settled).toBe(true);
			const start = shots.length;
			const close = closeUpView(TABLE, () => ({ x: them.x, y: them.height.value, z: them.z }));
			visit.closeUp(close, aspect);
			run(3, resizing(strip, full));
			expect(director.settled).toBe(true);
			expect(shots.at(-1)).toEqual(close(aspect));
			const arrived = shots.length;
			visit.closeUp(null, aspect);
			run(3, resizing(full, strip));
			expect(director.settled).toBe(true);
			expect(shots.at(-1)).toEqual((shape === 'wide' ? stripView : tallView)(TABLE)(aspect));

			const where = (i: number): Point => {
				const shot = shots[i];
				if (!shot) throw new Error(`no frame ${i}`);
				return cameraPosition(shot);
			};
			const apart = (i: number, j: number): number => gap(where(i), where(j));
			const way = apart(start - 1, arrived - 1);
			let step = 0;
			let lurch = 0;
			for (let i = start; i < shots.length; i++) {
				step = Math.max(step, apart(i - 1, i));
				if (i > start) lurch = Math.max(lurch, Math.abs(apart(i - 1, i) - apart(i - 2, i - 1)));
			}
			// A cut would take the whole way in one frame.
			expect(step).toBeLessThan(way / 8);
			expect(lurch).toBeLessThan(0.25);
			// On the way in, it only ever comes closer to them.
			const seen = { x: them.x, y: them.height.value + 0.7, z: them.z };
			for (let i = start + 1; i < arrived; i++)
				expect(gap(where(i), seen), `frame ${i - start}`).toBeLessThanOrEqual(
					gap(where(i - 1), seen) + 1e-6,
				);
		},
	);
});
