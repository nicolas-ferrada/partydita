// The close-up of one avatar at a table, for the end-of-round moment: the camera moved in on them
// from the strip's side of the table, turned around them and raised over those before them as
// little as keeps everyone seated nearer the camera, and what stands at the table, off their face,
// framing them whole, their name over them included, in the upper part of the screen, so that what
// the page says over the moment's lower part covers none of them.
import { MathUtils } from 'three';
import { BODY_PROFILE, BODY_RADIUS, SCALE } from '../avatars/body';
import { LIFT, type Seat } from '../avatars/crowd';
import type { Point } from '../shot';
import type { Blocker, Table } from '../tables';
import type { View } from './director';

/** The vertical field of view, in degrees: no wider than the plaza's views, so nothing bends. */
const FOV = 30;
/** Above the ground, in degrees: from about their eyes' height, a little over the table. */
const EL = 10;
/** How far over where they stand the camera aims, in metres: about their middle, seated. */
const AIM = 0.7;
/**
 * The least the shot shows at their distance, in metres: as tall as an avatar with their name
 * over them and the ground under them, and as wide as one with their arms out.
 */
const TALL = 2.6;
const WIDE = 1.5;
/**
 * How far above the middle of the picture they show, in screen units (-1 to 1): their middle at
 * 65% of its height, leaving its lower third to the words over it.
 */
export const RAISE = 0.3;

/** The highest the camera looks down on them from, in degrees, over those seated before them. */
const MAX_EL = 40;

/** The furthest the camera turns around them from the strip's side, either way, in degrees. */
const MAX_TURN = 90;

/**
 * Their face's points, which nobody seated before them may cover: the middle of each eye, and the
 * corners and the foot of their mouth, as how far across from their middle, how high over their
 * feet and how far forward, in metres, about where the avatar's parts draw them.
 */
const FACE: readonly (readonly [number, number, number])[] = [
	[-0.15, 0.56, 0.35],
	[0.15, 0.56, 0.35],
	[-0.085, 0.4, 0.39],
	[0.085, 0.4, 0.39],
	[0, 0.34, 0.39],
];

/**
 * What anyone seated takes up, as slabs from a height to another, in metres, each as wide as its
 * widest: their round body, and over it the tallest hat anyone wears, a top hat, its brim and its
 * crown.
 */
const OUTLINE: readonly { readonly low: number; readonly high: number; readonly radius: number }[] =
	[
		...BODY_PROFILE.slice(1).map(([radius, high], i) => {
			const [below = 0, low = 0] = BODY_PROFILE[i] ?? [];
			return { low: low * SCALE, high: high * SCALE, radius: Math.max(below, radius) * SCALE };
		}),
		{ low: 0.8, high: 0.84, radius: 0.39 },
		{ low: 0.83, high: 1.27, radius: 0.27 },
	];

/** How far clear of their face what anyone before them takes up keeps, at the least, in metres. */
const GRAZE = 0.03;

/**
 * How far over what stands at the table the line to their face keeps, at the least, in metres: their
 * breath and the way they lean move their face a little.
 */
const OVER = 0.05;

/** How far the camera stands from where it aims, in metres, on a screen of `aspect`. */
const distance = (aspect: number): number =>
	Math.max(TALL, WIDE / aspect) / (2 * Math.tan(MathUtils.degToRad(FOV) / 2));

/**
 * How far the close-up's camera stands from where it aims, nearest and furthest, in metres: on a
 * screen as wide as tall or wider, and on a phone in portrait, about 9:19.5, the narrowest it frames.
 */
const DISTANCES = [distance(1), distance(9 / 19.5)];

/**
 * How near, on the ground, the line from `from` to `to` comes to `point`, between `start` and
 * `end` of the way along it.
 */
function nearestTo(
	point: { readonly x: number; readonly z: number },
	from: Point,
	to: Point,
	start: number,
	end: number,
): number {
	const dx = to.x - from.x;
	const dz = to.z - from.z;
	const length = dx * dx + dz * dz;
	const t = length === 0 ? start : ((point.x - from.x) * dx + (point.z - from.z) * dz) / length;
	const k = Math.min(end, Math.max(start, t));
	return Math.hypot(from.x + dx * k - point.x, from.z + dz * k - point.z);
}

/**
 * Whether the line from `from` to `to` on the ground, between `start` and `end` of the way along
 * it, crosses `box`, as wide again as `margin` to each side, turned as it stands.
 */
function crosses(
	box: Blocker,
	margin: number,
	from: Point,
	to: Point,
	start: number,
	end: number,
): boolean {
	// In the box's own frame, where it isn't turned.
	const turn = box.turn ?? 0;
	const local = ({ x, z }: Point): { x: number; z: number } => ({
		x: (x - box.x) * Math.cos(turn) - (z - box.z) * Math.sin(turn),
		z: (x - box.x) * Math.sin(turn) + (z - box.z) * Math.cos(turn),
	});
	const a0 = local(from);
	const a1 = local(to);
	let low = start;
	let high = end;
	for (const [p, d, lo, hi] of [
		[a0.x, a1.x - a0.x, -box.hx - margin, box.hx + margin],
		[a0.z, a1.z - a0.z, -box.hz - margin, box.hz + margin],
	] as const) {
		if (d === 0) {
			if (p < lo || p > hi) return false;
			continue;
		}
		const a = (lo - p) / d;
		const b = (hi - p) / d;
		low = Math.max(low, Math.min(a, b));
		high = Math.min(high, Math.max(a, b));
	}
	return low < high;
}

/**
 * Whether anyone seated in `seats`, or any of `blockers`, covers the face of whoever stands at
 * `at`, `height` high and turned to the camera, as the camera looks at them from `az` and `el`
 * degrees, as near or as far as it stands on any screen: whether the line from the camera to any
 * point of their face goes through what any of them takes up.
 */
function faceCovered(
	at: Point,
	height: number,
	seats: readonly Seat[],
	blockers: readonly Blocker[],
	az: number,
	el: number,
): boolean {
	const a = MathUtils.degToRad(az);
	const e = MathUtils.degToRad(el);
	const toward = { x: Math.cos(a), z: Math.sin(a) };
	const right = { x: Math.sin(a), z: -Math.cos(a) };
	return DISTANCES.some((dist) => {
		const camera = {
			x: at.x + Math.cos(e) * toward.x * dist,
			y: height + AIM + Math.sin(e) * dist,
			z: at.z + Math.cos(e) * toward.z * dist,
		};
		return FACE.some(([side, up, forward]) => {
			const face = {
				x: at.x + right.x * side + toward.x * forward,
				y: height + up,
				z: at.z + right.z * side + toward.z * forward,
			};
			// How far along the line from the camera down to the face it is at a height.
			const along = (y: number): number => (y - camera.y) / (face.y - camera.y);
			const blocked = blockers.some((box) =>
				crosses(box, GRAZE, camera, face, Math.max(0, along(box.high + OVER)), 1),
			);
			return (
				blocked ||
				seats.some((seat) =>
					OUTLINE.some(({ low, high, radius }) => {
						// The part of the line within the slab's heights, short of the face: past it, the
						// slab would be behind the face.
						const from = Math.max(0, along(seat.height + high));
						const to = Math.min(1, along(seat.height + low));
						if (from >= to) return false;
						return nearestTo(seat, camera, face, from, to) < radius + GRAZE;
					}),
				)
			);
		});
	});
}

/**
 * Where the camera looks at whoever is at `at` from, in degrees around and above them: from the
 * strip's side of `table`, turned around them and raised over those before them as little as keeps
 * everyone in its other seats, taken or not, as anyone may sit down meanwhile, and what stands at
 * the table (`Table.blockers`), off their face, or where nothing does, from as high as it goes: the
 * least turn and rise together, a degree of either counting as much, so that it stays about as low
 * as their eyes where a little turn does, and rises over a row before them, or what stands on the
 * table, rather than swing far round.
 */
function closeUpAngles(table: Table, at: Point): { readonly az: number; readonly el: number } {
	const seat = table.seats.find((s) => Math.hypot(s.x - at.x, s.z - at.z) <= BODY_RADIUS);
	// They stand out as it moves in, risen over their seat.
	const height = (seat?.height ?? at.y) + LIFT;
	const others = table.seats.filter((s) => s !== seat);
	for (let cost = 0; cost <= MAX_TURN + MAX_EL - EL; cost++) {
		for (let el = EL; el <= MAX_EL; el++) {
			const turn = cost - (el - EL);
			if (turn < 0 || turn > MAX_TURN) continue;
			for (const az of turn === 0
				? [table.strip.az]
				: [table.strip.az - turn, table.strip.az + turn])
				if (!faceCovered(at, height, others, table.blockers, az, el)) return { az, el };
		}
	}
	return { az: table.strip.az, el: MAX_EL };
}

/**
 * The close-up of whoever stands where `where` says, on the ground with how high they're lifted,
 * as `y`, looked at from where `closeUpAngles` gives for where they're first found. Read on every
 * frame, so the camera follows them as they move. Where nobody is, as when they go, it holds on
 * where they were last, and with nobody ever, on the table, from the strip's side.
 */
export function closeUpView(table: Table, where: () => Point | null): View {
	let last: Point = { x: table.strip.target.x, y: 0, z: table.strip.target.z };
	// Picked once: picked again as they moved, they could swing the camera round in a frame.
	let angles: { readonly az: number; readonly el: number } | null = null;
	return (aspect) => {
		const found = where();
		const at = found ?? last;
		last = at;
		if (found && angles === null) angles = closeUpAngles(table, found);
		return {
			az: angles?.az ?? table.strip.az,
			el: angles?.el ?? EL,
			dist: distance(aspect),
			fov: FOV,
			target: { x: at.x, y: at.y + AIM, z: at.z },
			shift: [0, RAISE],
		};
	};
}
