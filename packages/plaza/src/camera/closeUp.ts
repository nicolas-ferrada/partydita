// The close-up of one avatar at a table, for the end-of-round moment: the camera moved in on them
// square on to the row they sit in, so that those seated beside them stand apart at its sides,
// turned around them and raised over those before them as little as keeps everyone seated nearer
// the camera, and what stands at the table, off their face, framing them whole, their hat and the
// name over them included, in the upper part of the screen, so that what the page says over the
// moment's lower part covers none of their face.
import { MathUtils } from 'three';
import { BODY_PROFILE, BODY_RADIUS, SCALE } from '../avatars/body';
import { LIFT, type AvatarView, type Seat } from '../avatars/crowd';
import { PROPS, type Prop } from '../layout';
import type { Point } from '../shot';
import type { Blocker, Table } from '../tables';
import type { View } from './director';
import type { Spot } from './frame';

/** The vertical field of view, in degrees: no wider than the plaza's views, so nothing bends. */
const FOV = 30;
/** Above the ground, in degrees: from about their eyes' height, a little over the table. */
const EL = 10;
/**
 * How far over where they stand the camera aims at most, in metres: about the middle of them, their
 * hat and the name over them, seated.
 */
const AIM = 0.8;
/**
 * The least the shot shows at their distance, in metres: as tall as keeps them whole over the
 * picture's lower third, from the foot of their mouth to the tallest hat anyone wears, a top hat,
 * with the name over them under its top; and as wide as they are with their arms out, which on a
 * narrow screen, as a phone in portrait, frames them from further back. Framed tighter, a screen as
 * wide as a computer's would cut their hat and then their head; looser, it showed those beside them
 * as big as they are in a row of four or five.
 */
const TALL = 2.05;
const WIDE = 1.5;
/**
 * How far above the middle of the picture where it aims shows, in screen units (-1 to 1): at 65% of
 * its height, leaving its lower third to the words over it.
 */
export const RAISE = 0.3;
/** The share of the picture's height, at its foot, that the words over it take at most. */
const WORDS = 1 / 3;

/** The highest the camera looks down on them from, in degrees, over those seated before them. */
const MAX_EL = 40;

/** The furthest the camera turns around them from square on to their row, either way, in degrees. */
const MAX_TURN = 90;

/** A point of their face, as how far across from their middle, how high and how far forward. */
export type FacePoint = readonly [number, number, number];

/**
 * The corners of their mouth, as how far across from their middle, how high over their feet and how
 * far forward, in metres, about where the avatar's parts draw it.
 */
export const MOUTH_CORNERS: readonly [FacePoint, FacePoint] = [
	[-0.085, 0.4, 0.39],
	[0.085, 0.4, 0.39],
];

/**
 * Their face's points, which nobody seated before them may cover: the middle of each eye, and the
 * corners and the foot of their mouth, as MOUTH_CORNERS says them.
 */
export const FACE: readonly FacePoint[] = [
	[-0.15, 0.56, 0.35],
	[0.15, 0.56, 0.35],
	...MOUTH_CORNERS,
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
export const OVER = 0.05;

/** How far over the lower third, where the words go, the foot of their mouth shows, in screen units. */
const CLEAR = 0.03;

/** The foot of their mouth, the lowest of their face: how high over their feet, and how far forward. */
const [, MOUTH_UP, MOUTH_FORWARD] = FACE.reduce((lowest, point) =>
	point[1] < lowest[1] ? point : lowest,
);

/** How tall the shot shows at their distance, in metres, on a screen of `aspect`. */
const tallOn = (aspect: number): number => Math.max(TALL, WIDE / aspect);

/** How far the camera stands from where it aims, in metres, on a screen of `aspect`. */
const distance = (aspect: number): number =>
	tallOn(aspect) / (2 * Math.tan(MathUtils.degToRad(FOV) / 2));

/**
 * How far over where they stand the camera aims, in metres, looking down `el` degrees on a screen
 * of `aspect`: at about their middle, or where the shot is as short as it goes, as on a screen wider
 * than tall, as low as keeps the foot of their mouth over the lower third, leaving the most room
 * over them for their hat and their name. Their face stands forward of where it aims, toward the
 * camera, which looks down on it, so that the nearer the camera, the lower it shows: worked out from
 * where the camera stands.
 */
function aimOn(aspect: number, el: number): number {
	const e = MathUtils.degToRad(el);
	const dist = distance(aspect);
	// How far up the picture from where it aims the foot of their mouth shows, in metres for each
	// metre ahead of the camera: under it, just over the lower third.
	const shows = (-1 + 2 * WORDS + CLEAR - RAISE) * Math.tan(MathUtils.degToRad(FOV) / 2);
	// How far over the foot of their mouth it aims, for that to show just there.
	const over =
		(-MOUTH_FORWARD * Math.sin(e) - shows * (dist - MOUTH_FORWARD * Math.cos(e))) /
		(Math.cos(e) + shows * Math.sin(e));
	return Math.min(AIM, MOUTH_UP + over);
}

/**
 * The shapes of screen the close-up's camera stands nearest and furthest on: framing its shortest,
 * and a phone in portrait, about 9:19.5, the narrowest it frames.
 */
const NEAREST_FURTHEST = [Number.POSITIVE_INFINITY, 9 / 19.5];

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
	return NEAREST_FURTHEST.some((aspect) => {
		const aim = aimOn(aspect, el);
		const dist = distance(aspect);
		const camera = {
			x: at.x + Math.cos(e) * toward.x * dist,
			y: height + aim + Math.sin(e) * dist,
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
 * Where a camera looks square on at the row where `seat` is, among `others`, in degrees around it:
 * across the line through the seats on either side of it, or through it and the one beside it at
 * an end, from the side it faces, so that those beside it stand at the picture's sides rather than
 * behind it or before it, as they would where the row comes round toward the strip's camera.
 */
function squareOn(seat: Seat, others: readonly Seat[]): number {
	const apart = (s: Seat): number => Math.hypot(s.x - seat.x, s.z - seat.z);
	const [first, second] = [...others].sort((a, b) => apart(a) - apart(b));
	if (!first) return 90 - MathUtils.radToDeg(seat.facing);
	// Beside it on the other side, the second nearest is about as near as the first; at an end, it's
	// a seat further along, about twice as far.
	const other = second && apart(second) < 1.5 * apart(first) ? second : seat;
	const along = { x: other.x - first.x, z: other.z - first.z };
	const ahead = { x: Math.sin(seat.facing), z: Math.cos(seat.facing) };
	const toward = -along.z * ahead.x + along.x * ahead.z >= 0 ? 1 : -1;
	return MathUtils.radToDeg(Math.atan2(along.x * toward, -along.z * toward));
}

/**
 * Where the camera looks at whoever is at `at` from, in degrees around and above them: square on to
 * the row of `table`'s seats where they sit (squareOn), or standing by it, from its strip's side,
 * turned around them and raised over those before them as little as keeps everyone in its other
 * seats, taken or not, as anyone may sit down meanwhile, and what stands at the table
 * (`Table.blockers`), off their face, or where nothing does, from as high as it goes: the least
 * turn and rise together, a degree of either counting as much, so that it stays about as low as
 * their eyes where a little turn does, and rises over a row before them, or what stands on the
 * table, rather than swing far round.
 */
function closeUpAngles(table: Table, at: Point): { readonly az: number; readonly el: number } {
	const seat = table.seats.find((s) => Math.hypot(s.x - at.x, s.z - at.z) <= BODY_RADIUS);
	// They stand out as it moves in, risen over their seat.
	const height = (seat?.height ?? at.y) + LIFT;
	const others = table.seats.filter((s) => s !== seat);
	const base = seat ? squareOn(seat, others) : table.strip.az;
	for (let cost = 0; cost <= MAX_TURN + MAX_EL - EL; cost++) {
		for (let el = EL; el <= MAX_EL; el++) {
			const turn = cost - (el - EL);
			if (turn < 0 || turn > MAX_TURN) continue;
			for (const az of turn === 0 ? [base] : [base - turn, base + turn])
				if (!faceCovered(at, height, others, table.blockers, az, el)) return { az, el };
		}
	}
	return { az: base, el: MAX_EL };
}

/**
 * The way whoever is at `at` faces the close-up's camera at `table`, as the crowd turns them (0
 * faces +z): the side it looks at them from (closeUpAngles), which a launch to the fountain lands
 * on and turns to, so that the close-up sees their face there.
 */
export function closeUpFacing(table: Table, at: Point): number {
	const a = MathUtils.degToRad(closeUpAngles(table, at).az);
	return Math.atan2(Math.cos(a), Math.sin(a));
}

/**
 * How far out from where it stands each of the plaza's tall props reaches between a face and the
 * close-up's camera, in metres, as `props/trees.ts` and the posts draw them: a tree's lowest leaves,
 * from about 0.8 m up; a palm's trunk, leaning out as it rises; a post. What's lower, a pot or a
 * bench, stays under the line from the camera to a face.
 */
function tallReach(prop: Prop): number {
	switch (prop.kind) {
		case 'tree':
			return 1 * prop.size;
		case 'palm':
			return 0.35 * prop.size;
		case 'lampPost':
		case 'mast':
			return 0.1;
		default:
			return 0;
	}
}

/** How far clear of a tall prop the line from the camera to a face keeps: half a face, and some. */
const FACE_CLEAR = 0.2;

/**
 * Whether the close-up's camera, looking at whoever is at `at` from the way they face, `faces` (0
 * faces +z, as closeUpFacing gives it), sees them past the plaza's tall props, as far back as it
 * stands on any screen, and looking down as little as it does.
 */
export function closeUpSees(at: Spot, faces: number): boolean {
	const reach = Math.max(...NEAREST_FURTHEST.map(distance)) * Math.cos(MathUtils.degToRad(EL));
	const toward = { x: Math.sin(faces), z: Math.cos(faces) };
	const camera = { x: at.x + toward.x * reach, y: 0, z: at.z + toward.z * reach };
	return PROPS.every((prop) => {
		const r = tallReach(prop);
		return r === 0 || nearestTo(prop.at, { ...at, y: 0 }, camera, 0, 1) > r + FACE_CLEAR;
	});
}

/**
 * Whether whoever stands at `other` stands before whom the close-up is on, at `at`, between them and
 * the camera at `eye`: nearer it at all, as a passer-by the camera, in close, would show over them,
 * even half a body before them, as between their seat and the table.
 */
export function inTheWay(at: Spot, other: Spot, eye: Spot): boolean {
	return (other.x - at.x) * (eye.x - at.x) + (other.z - at.z) * (eye.z - at.z) > 0;
}

/**
 * Whether the close-up at a table on the avatar `on`, drawn at `at`, sets aside `other`, where they
 * stand, the camera at `eye`: whoever stands, not sat down, in the way (inTheWay), but never whom
 * it's on. A stunt draws them off their own spot without moving it, back from the camera or to a
 * side, so that their own spot can stand between where they're drawn and the camera.
 */
export function stepsAside(
	on: number,
	at: Spot,
	other: Pick<AvatarView, 'id' | 'x' | 'z' | 'sit'>,
	eye: Spot,
): boolean {
	return other.id !== on && other.sit.value < 0.5 && inTheWay(at, other, eye);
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
			target: { x: at.x, y: at.y + aimOn(aspect, angles?.el ?? EL), z: at.z },
			shift: [0, RAISE],
		};
	};
}
