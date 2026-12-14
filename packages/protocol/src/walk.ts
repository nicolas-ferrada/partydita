// Where a member is in the plaza, which the room passes to its other members: each client draws the
// walks along its own plaza's paths, since the server knows nothing of the plaza's map.
import { number, object, ProtocolError, string, type Reader } from './parse';

/** A point on the plaza's ground, in metres: x, and z. */
export type Place = readonly [x: number, z: number];

/** A seat at one of the plaza's tables, by the ids the clients' plaza gives them. */
export interface TableSeat {
	readonly table: string;
	readonly seat: number;
}

/**
 * Where a member is (`pos`), and at most one thing they're doing there: walking to a place along
 * the plaza's paths (a tap), steered a way (keys or a stick), or sitting. With none, they stand.
 */
export type Walk =
	| {
			readonly pos: Place;
			/**
			 * Which way they face as they stand, in degrees as `dir` counts them. Left out, the walk
			 * doesn't say.
			 */
			readonly face?: number;
	  }
	| { readonly pos: Place; readonly to: Place }
	| {
			readonly pos: Place;
			/** In whole degrees: 0 toward +x, 90 toward +z. */
			readonly dir: number;
	  }
	| { readonly pos: Place; readonly sit: TableSeat };

/** A walk with when the room got it, on the server's clock. */
export type TimedWalk = Walk & { readonly at: number };

/**
 * At most one walk every this long, and none while standing still without turning. A tap sends
 * one, and so do stopping, turning where one stands, sitting and standing up.
 */
export const WALK_INTERVAL_MS = 250;

/** While steered, a walk goes out when the heading changes, and at least this often. */
export const STEERED_WALK_INTERVAL_MS = 1_000;

/** A place as the room passes it on: two numbers. */
export const place: Reader<Place> = (value, at) => {
	if (!Array.isArray(value) || value.length !== 2) throw new ProtocolError(at, 'two numbers');
	return [number(value[0], `${at}[0]`), number(value[1], `${at}[1]`)];
};

const tableSeat: Reader<TableSeat> = object((seat) => ({
	table: seat.required('table', string),
	seat: seat.required('seat', number),
}));

// The room counts a null field as left out.
function orLeftOut<T>(read: Reader<T>): Reader<T | undefined> {
	return (value, at) => (value === undefined || value === null ? undefined : read(value, at));
}

const walkFields = object((walk) => ({
	pos: walk.required('pos', place),
	to: walk.required('to', orLeftOut(place)),
	dir: walk.required('dir', orLeftOut(number)),
	sit: walk.required('sit', orLeftOut(tableSeat)),
}));

/** A way to face, as the room passes it on: from 0 up to, not including, 360. */
const facing: Reader<number> = (value, at) => {
	const degrees = number(value, at);
	if (degrees < 0 || degrees >= 360) throw new ProtocolError(at, 'a number from 0 up to 360');
	return degrees;
};

const standingFields = object((walk) => ({ face: walk.required('face', orLeftOut(facing)) }));

/**
 * A walk the room passed on. One with more than one of `to`, `dir` and `sit` is off-shape, and so
 * is one that stands facing a way that isn't one. Only a walk that stands says which way they face:
 * a `face` with anything else is left out, unread, as the room leaves it out.
 */
export const walk: Reader<Walk> = (value, at) => {
	const { pos, to, dir, sit } = walkFields(value, at);
	if (given(to, dir, sit) > 1) throw new ProtocolError(at, 'one of to, dir and sit at most');
	if (to !== undefined) return { pos, to };
	if (dir !== undefined) return { pos, dir };
	if (sit !== undefined) return { pos, sit };
	const { face } = standingFields(value, at);
	return face === undefined ? { pos } : { pos, face };
};

export const timedWalk: Reader<TimedWalk> = (value, at) => ({
	...walk(value, at),
	...object((timed) => ({ at: timed.required('at', number) }))(value, at),
});

/**
 * The walk to send, in the shape the room takes: each place rounded to the centimetre, and a
 * heading, or the way one who stands faces, turned into a whole degree from 0 to 359. Null when it
 * isn't a walk at all: more than one of `to`, `dir` and `sit`, a number that isn't finite, or a seat
 * that isn't a table's id and an index in it. Only a walk that stands says which way they face. How
 * far a place or a table may go is the room's to decide: it drops what it doesn't take, so the app
 * never copies its limits.
 */
export function buildWalk(walk: Walk): Walk | null {
	// Read as optional fields, so that one the type rules out, sent anyway, is still counted.
	const { to, dir, sit, face } = walk as {
		to?: Place;
		dir?: number;
		sit?: TableSeat;
		face?: number;
	};
	if (given(to, dir, sit) > 1) return null;
	const pos = roundPlace(walk.pos);
	if (pos === null) return null;
	if (to !== undefined) {
		const there = roundPlace(to);
		return there === null ? null : { pos, to: there };
	}
	if (dir !== undefined) return Number.isFinite(dir) ? { pos, dir: wholeDegrees(dir) } : null;
	if (sit !== undefined) {
		const { table, seat } = sit;
		const isSeat = table !== '' && Number.isInteger(seat) && seat >= 0;
		return isSeat ? { pos, sit: { table, seat } } : null;
	}
	if (face === undefined) return { pos };
	return Number.isFinite(face) ? { pos, face: wholeDegrees(face) } : null;
}

/** A way, in degrees, as the room takes one: a whole degree from 0 to 359. */
function wholeDegrees(degrees: number): number {
	// 359.6 rounds to 360, which is 0, and a negative way turns the other way round.
	return ((Math.round(degrees) % 360) + 360) % 360;
}

function given(...fields: readonly unknown[]): number {
	return fields.filter((field) => field !== undefined).length;
}

function roundPlace([x, z]: Place): Place | null {
	const place: Place = [centimetres(x), centimetres(z)];
	return place.every((axis) => Number.isFinite(axis)) ? place : null;
}

/**
 * A place's x or z as the room takes it: rounded to the centimetre. Spots worked out from the
 * places the room passes on, and from the player's own, come out the same on every screen when
 * both are rounded alike.
 */
export function centimetres(metres: number): number {
	// `+ 0` turns the -0 that a small negative rounds to into 0.
	return Math.round(metres * 100) / 100 + 0;
}
