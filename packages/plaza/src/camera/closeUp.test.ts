import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { BODY_PROFILE, BODY_RADIUS, NAME_HEIGHT, SCALE } from '../avatars/body';
import { createCrowd, LIFT } from '../avatars/crowd';
import { PLAYER } from '../avatars/design';
import { createPlazaGrid, groundHeight } from '../nav/walkable';
import { createRandom } from '../random';
import { applyShot, cameraPosition, type Point, type Shot } from '../shot';
import { tableOf, TABLES } from '../tables';
import { createTableVisit } from '../tableVisit';
import { closeUpView, RAISE } from './closeUp';
import { createDirector, type View } from './director';
import { bandView, besideView, spaceBeside, stripView } from './strip';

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

/** A box on the screen, in CSS pixels from its top left corner. */
interface Box {
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly bottom: number;
}

const overlaps = (a: Box, b: Box): boolean =>
	a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * The widest and tallest a name over an avatar is set, in CSS pixels (labels.ts): ten of its 13 px
 * ems and its padding across, and a line of it and its padding high.
 */
const NAME_BOX = { width: 144, height: 19 };

/** The avatar's height, from its feet to the top of its body. */
const BODY_TOP = Math.max(...BODY_PROFILE.map(([, y]) => y)) * SCALE;

/**
 * How an avatar standing at `at`, on the ground with how high they're lifted, shows on a screen
 * `width` × `height` CSS pixels framed by `shot`: the box around its body, a round column as wide
 * as its widest, and the box of its name over it, as wide as a name is set.
 */
function outline(shot: Shot, width: number, height: number, at: Point): { body: Box; name: Box } {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, width / height);
	const toPixels = (x: number, y: number, z: number): { x: number; y: number } => {
		const p = new Vector3(x, y, z).project(camera);
		return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height };
	};
	const rim = Array.from({ length: 32 }, (_, i) => (i / 32) * 2 * Math.PI).flatMap((a) =>
		[at.y, at.y + BODY_TOP].map((y) =>
			toPixels(at.x + Math.cos(a) * BODY_RADIUS, y, at.z + Math.sin(a) * BODY_RADIUS),
		),
	);
	const xs = rim.map((p) => p.x);
	const ys = rim.map((p) => p.y);
	const tag = toPixels(at.x, at.y + NAME_HEIGHT, at.z);
	return {
		body: {
			left: Math.min(...xs),
			right: Math.max(...xs),
			top: Math.min(...ys),
			bottom: Math.max(...ys),
		},
		// Centred over its spot, and standing on it.
		name: {
			left: tag.x - NAME_BOX.width / 2,
			right: tag.x + NAME_BOX.width / 2,
			top: tag.y - NAME_BOX.height,
			bottom: tag.y,
		},
	};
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

	// The moment takes the whole screen, grown from the strip on top on a phone, and closing over
	// the game centered on a computer, so it's framed for the screens themselves.
	it.each([
		['a phone in portrait', 390, 844],
		['a phone turned sideways', 844, 390],
		['a 16:10 PC', 1440, 900],
		['a 16:9 PC', 1920, 1080],
	] as const)(
		'shows whom it is about with nobody seated before them, nor a name over them, at every seat of every table, full, on %s',
		(_, width, height) => {
			const covered: string[] = [];
			for (const table of TABLES) {
				table.seats.forEach((seat, s) => {
					// They stand out as it moves in on them, risen in their seat.
					const at = { x: seat.x, y: seat.height + LIFT, z: seat.z };
					const shot = closeUpView(table, () => at)(width / height);
					const camera = cameraPosition(shot);
					const away = (p: Point): number => Math.hypot(p.x - camera.x, p.z - camera.z);
					const them = outline(shot, width, height, at);
					table.seats.forEach((other, o) => {
						if (o === s) return;
						const where = { x: other.x, y: other.height, z: other.z };
						const theirs = outline(shot, width, height, where);
						const before = away(where) < away(at);
						// Nearer the camera, their body hides what's behind it. A name is the page's own
						// text over the canvas, so it hides whatever it's over, nearer or not.
						const hidden = [
							before && overlaps(theirs.body, them.body) && 'their body over the body',
							overlaps(theirs.name, them.body) && 'their name over the body',
							overlaps(theirs.name, them.name) && 'their name over the name',
						].filter(Boolean);
						if (hidden.length)
							covered.push(`${table.id}, seat ${s}, by seat ${o}: ${hidden.join(', ')}`);
					});
				});
			}
			expect(covered).toEqual([]);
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

	it('keeps the side it looks from where they were first found, as they move to another seat', () => {
		const [middle, beside] = [TABLE.seats[0], TABLE.seats[2]];
		if (!middle || !beside) throw new Error('no seat');
		let at: Point = { x: beside.x, y: 0, z: beside.z };
		const view = closeUpView(TABLE, () => at);
		const side = view(1.6).az;
		// At the seat beside the middle one, it turns to see past the end seat, which the middle
		// one doesn't need as far.
		expect(closeUpView(TABLE, () => ({ x: middle.x, y: 0, z: middle.z }))(1.6).az).not.toBe(side);
		at = { x: middle.x, y: 0, z: middle.z };
		expect(view(1.6).az).toBe(side);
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
// At every seat, since the camera turns around whom it moves in on, further at some than at others.
describe.each(TABLE.seats.map((_, place) => place))(
	'the close-up on seat %i handed to the director, with the host growing and shrinking',
	(place) => {
		// With the game centered, it's as wide as the client gives it there, rim included.
		it.each([
			['a phone in portrait', 390, 844, 'wide', 0],
			['a phone in portrait, with the band', 390, 844, 'band', 0],
			['a small phone, with the band', 360, 640, 'band', 0],
			['a PC', 1440, 900, 'wide', 0],
			['a PC with the game centered', 1440, 900, 'beside', 840],
			['a 16:9 PC with the game centered', 1280, 720, 'beside', 680],
			['a big 16:9 PC with the game centered', 1920, 1080, 'beside', 1152],
		] as const)(
			'moves in and back out without a jump or a lurch on %s',
			(_, width, height, shape, column) => {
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
				const seat = TABLE.seats[place];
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
				const visit = createTableVisit(crowd, director, [TABLE], plazaView, () => width);
				visit.setShape(shape === 'beside' ? { kind: shape, column } : { kind: shape });
				// The strip along the top, 30% of the height; the band there, 100 px tall, with a side
				// for the screen's buttons on each, which grows to the whole screen as the strip does;
				// or the whole screen beside the game, where the gap the game shows through closes over
				// it instead.
				const strip: Size =
					shape === 'wide'
						? { w: width, h: height * 0.3 }
						: shape === 'band'
							? { w: width - 120, h: 100 }
							: { w: width, h: height };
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

				visit.sitAt('impostor');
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
				const space = spaceBeside(width, column);
				const back =
					shape === 'wide'
						? stripView(TABLE)
						: shape === 'band'
							? bandView(TABLE)
							: besideView(TABLE, () => space);
				expect(shots.at(-1)).toEqual(back(aspect));

				const where = (i: number): Point => {
					const shot = shots[i];
					if (!shot) throw new Error(`no frame ${i}`);
					return cameraPosition(shot);
				};
				const apart = (i: number, j: number): number => gap(where(i), where(j));
				const way = apart(start - 1, arrived - 1);
				// Each leg's longest step in a frame, and how far the camera goes along it.
				const legs = [
					{ step: 0, path: 0, from: start, to: arrived },
					{ step: 0, path: 0, from: arrived, to: shots.length },
				];
				let lurch = 0;
				for (const leg of legs)
					for (let i = leg.from; i < leg.to; i++) {
						leg.step = Math.max(leg.step, apart(i - 1, i));
						leg.path += apart(i - 1, i);
						if (i > start) lurch = Math.max(lurch, Math.abs(apart(i - 1, i) - apart(i - 2, i - 1)));
					}
				// A cut would take the whole way in one frame. Back out, the strip's view refit to the
				// host as it shrinks steps back while the host is still tall, and comes in again: a
				// frame takes no more of the way the camera goes than of the way between the two.
				for (const leg of legs) expect(leg.step).toBeLessThan(Math.max(way, leg.path) / 8);
				expect(lurch).toBeLessThan(0.25);
				// On the way in, it never swings out: it only ever comes closer to them. The band looks at
				// their face from about as near as the close-up does on a phone in portrait, with a wider
				// angle: from it, the camera stays about as far, no more than 4% further than the further
				// of where it starts and where it ends, as it turns round them.
				const seen = { x: them.x, y: them.height.value + 0.7, z: them.z };
				const far = 1.04 * Math.max(gap(where(start - 1), seen), gap(where(arrived - 1), seen));
				for (let i = start + 1; i < arrived; i++)
					expect(gap(where(i), seen), `frame ${i - start}`).toBeLessThanOrEqual(
						shape === 'band' ? far : gap(where(i - 1), seen) + 1e-6,
					);
			},
		);
	},
);
