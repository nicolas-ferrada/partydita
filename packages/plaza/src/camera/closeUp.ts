// The close-up of one avatar at a table, for the end-of-round moment: the camera moved in on them
// from the strip's side of the table, turned around them so that nobody in the table's other seats
// stands before them or puts a name over them, framing them whole, their name over them included,
// in the upper part of the screen, so that what the page says over the moment's lower part covers
// none of them.
import { MathUtils } from 'three';
import { BODY_RADIUS } from '../avatars/body';
import type { Point } from '../shot';
import type { Table } from '../tables';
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

/**
 * How far across the camera's view every other seat stands from theirs, at the least, for nobody
 * seated there to hide them, in metres: two avatars side by side, and a hand between them. It
 * keeps the names over them apart too, theirs raised over the rest as they stand out, since a name
 * is set no wider than about an avatar.
 */
const CLEAR = 2 * BODY_RADIUS + 0.1;

/** The furthest the camera turns around them from the strip's side, either way, in degrees. */
const MAX_TURN = 90;

/**
 * The side the camera looks at whoever is at `at` from, as a shot's azimuth: from the strip's side
 * of `table`, turned around them as little as keeps each of its other seats CLEAR across the view
 * from them, or where no turn does, as far as it can. Every seat counts, taken or not, as anyone may
 * sit down meanwhile; the one they're in doesn't.
 *
 * Measured across the view, as if from infinitely far, it holds however far back the screen's
 * shape puts the camera: from nearer, it sees round those before them more.
 */
function closeUpSide(table: Table, at: Point): number {
	const others = table.seats.filter(
		(seat) => Math.hypot(seat.x - at.x, seat.z - at.z) > BODY_RADIUS,
	);
	/** How far across the view from `az` the nearest other seat is from them, up to CLEAR. */
	const clearFrom = (az: number): number => {
		const a = MathUtils.degToRad(az);
		const across = { x: Math.sin(a), z: -Math.cos(a) };
		const nearest = Math.min(
			...others.map(({ x, z }) => Math.abs((x - at.x) * across.x + (z - at.z) * across.z)),
		);
		return Math.min(CLEAR, nearest);
	};
	let side = table.strip.az;
	let best = clearFrom(side);
	// Outward from the strip's side, a degree at a time: of two as clear, the nearer it wins.
	for (let turn = 1; turn <= MAX_TURN && best < CLEAR; turn++) {
		for (const az of [table.strip.az - turn, table.strip.az + turn]) {
			const clear = clearFrom(az);
			if (clear > best) {
				side = az;
				best = clear;
			}
		}
	}
	return side;
}

/**
 * The close-up of whoever stands where `where` says, on the ground with how high they're lifted,
 * as `y`, looked at from the side `closeUpSide` gives for where they're first found. Read on every
 * frame, so the camera follows them as they move. Where nobody is, as when they go, it holds on
 * where they were last, and with nobody ever, on the table, from the strip's side.
 */
export function closeUpView(table: Table, where: () => Point | null): View {
	let last: Point = { x: table.strip.target.x, y: 0, z: table.strip.target.z };
	// Picked once: a side picked again as they moved could swing the camera round in a frame.
	let side: number | null = null;
	const tan = Math.tan(MathUtils.degToRad(FOV) / 2);
	return (aspect) => {
		const found = where();
		const at = found ?? last;
		last = at;
		if (found && side === null) side = closeUpSide(table, found);
		const tall = Math.max(TALL, WIDE / aspect);
		return {
			az: side ?? table.strip.az,
			el: EL,
			dist: tall / (2 * tan),
			fov: FOV,
			target: { x: at.x, y: at.y + AIM, z: at.z },
			shift: [0, RAISE],
		};
	};
}
