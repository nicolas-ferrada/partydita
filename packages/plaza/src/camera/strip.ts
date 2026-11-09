// The strip: a table's seats, all of them or those a party sits in, framed for the strip's shape.
// Along the top of the screen, it's low, long and narrow. Shrunk to a slim band there, while a game
// needs the screen's height, it frames the faces of those seated, as big as the band lets them show.
// Beside a game's column centered over the screen, it frames the seats across the space to the
// column's left, which is tall, from a little higher, so that the seats further back show over
// those in front, and the rest of the screen shows the plaza around the table.
import { MathUtils } from 'three';
import { NAME_HEIGHT } from '../avatars/body';
import type { Seat } from '../avatars/crowd';
import { BAND_NAME_SIZE, nameTall } from '../labels';
import { NAME_GAP } from '../nameStack';
import { cameraPosition, fit, type Shot } from '../shot';
import type { Table } from '../tables';
import type { View } from './director';

/**
 * The strip the client lays out at a table: wide along the top of the screen, a slim band there
 * while a game needs the screen's height, or the whole screen beside a game's column `column` CSS
 * pixels wide, centered over it, the table in the space to the column's left.
 */
export type StripShape =
	| { readonly kind: 'wide' }
	| { readonly kind: 'band' }
	| { readonly kind: 'beside'; readonly column: number };

/**
 * The tables' strip shots are framed for a strip this shape, 1440 by 400 pixels: tall enough for
 * those seated and the names stacked over them, which a strip wider than this shape keeps, as a
 * phone turned sideways.
 */
export const STRIP_ASPECT = 1440 / 400;

/** The widest a strip's shot opens on a narrower strip, in degrees, before it steps back. */
const MAX_FOV = 30;

/** The tall shot's field of view, in degrees: no wider than the strip's, so nothing bends. */
const TALL_FOV = MAX_FOV;

/**
 * How far above and below where it aims the tall shot shows at least, in metres: those seated in
 * front with the ground under them, and those further back with their names over them. On a space
 * too wide for its seats to fill its width, as a window resized short and wide, this keeps them in.
 */
const TALL_HALF_HEIGHT = 1.5;

/**
 * How much higher the tall shot looks from than the table's strip, in degrees: a tall space has
 * height to spare, and from higher, the seats further back show over those in front, and over
 * what stands on the table.
 */
const TALL_LIFT = 8;

/**
 * How far past the outermost seats the band and the tall shot show, to each side, in metres: half
 * an avatar with an arm out to point. The names over them are kept within the picture as they're
 * placed (nameStack.ts).
 */
export const TALL_MARGIN = 0.6;

/** How high the tall shot aims, in metres: about the middle of a seated avatar and its name. */
const TALL_AIM = 0.9;

/**
 * The least the wide strip shows over and under where it aims, in metres. A strip of a few seats,
 * which their width alone would frame closer, keeps in this much on a strip as short as a phone's
 * turned sideways: those seated from their faces up, and over them two rows of names, which keep
 * the names of neighbours clear of each other as far apart as it then shows them.
 */
const STRIP_LEAST = 1.2;

/**
 * Where `seats` stand to a camera looking from `az` degrees round and `el` up: the middle of their
 * row on the ground, and for each, how far across the camera's view from that middle, and how much
 * nearer the camera, along its view. The nearer show bigger.
 */
function rowOf(seats: readonly Seat[], az: number, el: number) {
	const turn = MathUtils.degToRad(az);
	// The camera's axes on the ground: across its view to the right, and toward it.
	const right = { x: Math.sin(turn), z: -Math.cos(turn) };
	const toward = { x: Math.cos(turn), z: Math.sin(turn) };
	const across = seats.map(({ x, z }) => x * right.x + z * right.z);
	const depth = seats.map(({ x, z }) => x * toward.x + z * toward.z);
	const middle = (values: readonly number[]): number =>
		(Math.min(...values) + Math.max(...values)) / 2;
	const a = middle(across);
	const d = middle(depth);
	return {
		middle: { x: a * right.x + d * toward.x, z: a * right.z + d * toward.z },
		seats: seats.map((_, i) => ({
			side: Math.abs((across[i] ?? a) - a),
			nearer: ((depth[i] ?? d) - d) * Math.cos(MathUtils.degToRad(el)),
		})),
	};
}

/**
 * The shot of `seats` of `table` that its strip's would be with only them at it, for a strip of
 * STRIP_ASPECT: from the same side, as high and as wide, aimed as high at the middle of their row,
 * and as close as leaves as much room beside them as the table's own shot leaves beside its row.
 */
function stripShotOf(table: Table, seats: readonly Seat[]): Shot {
	const { strip } = table;
	const lens = Math.tan(MathUtils.degToRad(strip.fov) / 2) * STRIP_ASPECT;
	// How far past its outermost seats, across, the table's own shot shows where they stand.
	const room = Math.min(
		...rowOf(table.seats, strip.az, strip.el).seats.map(
			({ side, nearer }) => (strip.dist - nearer) * lens - side,
		),
	);
	const row = rowOf(seats, strip.az, strip.el);
	return {
		...strip,
		dist: Math.max(...row.seats.map(({ side, nearer }) => (side + room) / lens + nearer)),
		target: { x: row.middle.x, y: strip.target.y, z: row.middle.z },
	};
}

/**
 * The strip's view of `table`, framing `seats` of it: all of them, with its own shot, when left
 * out. Fewer show as their own shot would frame them (stripShotOf), but never closer than keeps
 * STRIP_LEAST over and under where it aims.
 */
export function stripView(table: Table, seats: readonly Seat[] = table.seats): View {
	const ref = seats.length < table.seats.length ? stripShotOf(table, seats) : table.strip;
	return (aspect) => {
		const shot = fit(ref, STRIP_ASPECT, aspect, MAX_FOV);
		const least = STRIP_LEAST / Math.tan(MathUtils.degToRad(shot.fov) / 2);
		return shot.dist < least ? { ...shot, dist: least } : shot;
	};
}

/**
 * How high over their seat the band shows those seated from, in metres: under their mouth, so that
 * their face shows whole, with where their arms rise from to point. What's lower, the table mostly
 * hides from the strip's side anyway.
 */
export const BAND_LOW = 0.15;

/**
 * How high over their seat the band shows those seated up to, in metres: the foot of the name over
 * them, which hangs from their seat, and stays as they rise on their turn.
 */
export const BAND_HIGH = NAME_HEIGHT;

/** How tall the band the client lays out is, in CSS pixels. */
const BAND = 100;

/** The most names the band stacks over a face. */
export const BAND_ROWS = 3;

/**
 * How wide a long name is on the band, in CSS pixels, at the size it's set there, as "Juan Pablo"
 * or "Valentina": the band stacks names enough rows high that one this wide covers none of its
 * neighbours' over seats as far apart as the band shows them.
 */
export const LONG_NAME = 60;

/**
 * The share of the band's height it leaves over the highest name's foot for `rows` of names, set
 * at the band's size, stacked so that none covers another (nameStack.ts). A share rather than
 * metres: a band of many seats shows them smaller, and the names take more of a metre there.
 */
export const bandNameRoom = (rows: number): number =>
	(rows * nameTall(BAND_NAME_SIZE) + (rows - 1) * NAME_GAP + 1) / BAND;

/**
 * How much further apart than a long name needs, as a share of it, neighbours on the band stand
 * before it leaves the room of one row fewer: closer, it leaves some of that row's room too, the
 * more the closer they stand, so that a band growing to the whole screen and back, as for the round's
 * moment, never jumps from one room to the other.
 */
const ROWS_EASE = 0.2;

/**
 * The band's view of `table`, framing `seats` of it, all of them when left out: the faces of those
 * seated, from the side and as high as its strip looks from, with the strip's own lens across, so
 * that a band of any width bends them as little as the strip does. It aims at the middle of the
 * seats, and stands as far back as keeps each of them, with room for an arm out to point, within
 * the band's width, and their faces and the names over them, with room for the names' text, within
 * its height: on a band of a few seats, the height says how big they show, and on one of many, the
 * width.
 */
export function bandView(table: Table, seats: readonly Seat[] = table.seats): View {
	const az = MathUtils.degToRad(table.strip.az);
	const el = MathUtils.degToRad(table.strip.el);
	// The camera's axes: across its view to the right on the ground, toward it from where it aims,
	// and up its picture.
	const right = { x: Math.sin(az), z: -Math.cos(az) };
	const toward = {
		x: Math.cos(el) * Math.cos(az),
		y: Math.sin(el),
		z: Math.cos(el) * Math.sin(az),
	};
	const up = { x: -Math.sin(el) * Math.cos(az), y: Math.cos(el), z: -Math.sin(el) * Math.sin(az) };
	const across = seats.map(({ x, z }) => x * right.x + z * right.z);
	const ground = seats.map(({ x, z }) => x * Math.cos(az) + z * Math.sin(az));
	const middle = (values: readonly number[]): number =>
		(Math.min(...values) + Math.max(...values)) / 2;
	const a = middle(across);
	const g = middle(ground);
	const heights = seats.map(({ height }) => height);
	const target = {
		x: a * right.x + g * Math.cos(az),
		y: (Math.min(...heights) + BAND_LOW + Math.max(...heights) + BAND_HIGH) / 2,
		z: a * right.z + g * Math.sin(az),
	};
	// For each seat's shoulders and the top of the name over them, how far up the picture from where
	// the camera aims, and how much nearer the camera; and for each seat, how far to the side it
	// needs the view to reach, and how much nearer it is.
	const relative = (seat: Seat, y: number) => {
		const p = { x: seat.x - target.x, y: seat.height + y - target.y, z: seat.z - target.z };
		return {
			up: p.x * up.x + p.y * up.y + p.z * up.z,
			nearer: p.x * toward.x + p.y * toward.y + p.z * toward.z,
		};
	};
	const tall = seats.flatMap((seat) => [relative(seat, BAND_LOW), relative(seat, BAND_HIGH)]);
	const wide = seats.map((seat, i) => ({
		side: Math.abs((across[i] ?? a) - a) + TALL_MARGIN,
		nearer: relative(seat, target.y - seat.height).nearer,
	}));
	// The strip's lens across: as wide an angle as its shot takes on the strip it's framed for.
	const lens = Math.tan(MathUtils.degToRad(table.strip.fov) / 2) * STRIP_ASPECT;
	const widest = Math.tan(MathUtils.degToRad(MAX_FOV) / 2);
	// How far apart neighbouring seats stand across the camera's view, the nearest two, in metres.
	const sorted = [...across].sort((p, q) => p - q);
	const apart = Math.min(...sorted.slice(1).map((value, i) => value - (sorted[i] ?? value)));
	return (aspect) => {
		const tanHalf = Math.min(widest, lens / aspect);
		/** How far back it stands with `room` of its height left over them for the names. */
		const back = (room: number): number =>
			Math.max(
				...tall.map(({ up: y, nearer }) => Math.abs(y) / (tanHalf * (1 - room)) + nearer),
				...wide.map(({ side, nearer }) => side / (tanHalf * aspect) + nearer),
			);
		// As few rows of names as keep a long one clear of its neighbours': a narrow band of many
		// seats needs more, and every row it leaves them shows those seated smaller. Just past what
		// a row fewer needs, it eases from that row's room to the fewer's.
		let room = bandNameRoom(BAND_ROWS);
		for (let rows = 1; rows < BAND_ROWS; rows++) {
			const pixels = (BAND * apart) / (2 * tanHalf * back(bandNameRoom(rows)));
			const past = (rows * pixels) / LONG_NAME - 1;
			if (past >= 0) {
				const k = Math.min(1, past / ROWS_EASE);
				room = bandNameRoom(rows + 1) + (bandNameRoom(rows) - bandNameRoom(rows + 1)) * k;
				break;
			}
		}
		return {
			az: table.strip.az,
			el: table.strip.el,
			dist: back(room),
			fov: MathUtils.radToDeg(2 * Math.atan(tanHalf)),
			target,
			// Down by the room for the names, which the picture keeps over what it frames.
			shift: [0, -room],
		};
	};
}

/**
 * The least share of the canvas's width that the space beside the column takes: a column as wide as
 * the canvas, as for a moment while a window shrinks before the client lays the strip along the
 * top, would leave the table no width to be framed in.
 */
const LEAST_SPACE = 0.05;

/**
 * The share of a canvas `width` CSS pixels wide, from its left, that the space to the left of a
 * column `column` pixels wide, centered over it, takes.
 */
export function spaceBeside(width: number, column: number): number {
	return Math.min(1, Math.max(LEAST_SPACE, (width - column) / 2 / width));
}

/**
 * The view of `table` beside a game's column centered over the canvas, the space to the column's
 * left taking `space()` of the canvas's width, framing `seats` of it, all of them when left out:
 * those framed in that space as on a canvas of its own, the camera standing where it would, and
 * moved across so that the middle of that space shows the middle of their seats. The rest of the
 * canvas shows the plaza to the table's right.
 */
export function besideView(
	table: Table,
	space: () => number,
	seats: readonly Seat[] = table.seats,
): View {
	const tall = tallView(table, seats);
	return (aspect) => {
		const share = space();
		// The middle of the space, from -1 at the canvas's left edge to 1 at its right.
		return { ...tall(aspect * share), shift: [share - 1, 0] };
	};
}

/**
 * The view of `seats` of `table` in a tall space, from the side its strip looks from, a little
 * higher: aimed at the middle of their row, and as far back as keeps them all across the space's
 * width, and those seated there whole in its height.
 */
function tallView(table: Table, seats: readonly Seat[]): View {
	const el = table.strip.el + TALL_LIFT;
	const tanHalf = Math.tan(MathUtils.degToRad(TALL_FOV) / 2);
	const row = rowOf(seats, table.strip.az, el);
	const shot: Shot = {
		az: table.strip.az,
		el,
		dist: 0,
		fov: TALL_FOV,
		target: { x: row.middle.x, y: TALL_AIM, z: row.middle.z },
		shift: [0, 0],
	};
	return (aspect) => ({
		...shot,
		dist: Math.max(
			TALL_HALF_HEIGHT / tanHalf,
			...row.seats.map(({ side, nearer }) => (side + TALL_MARGIN) / (tanHalf * aspect) + nearer),
		),
	});
}

/**
 * The places of `table`'s seats as the strip's shot of it shows them, from its left to its right:
 * how far across the camera's view each one is, for how far ahead of it.
 */
export function seatsFromLeft(table: Table): number[] {
	const camera = cameraPosition(table.strip);
	const az = (table.strip.az * Math.PI) / 180;
	// On the ground, the camera looks back along its azimuth, and its right is a quarter turn off.
	const ahead = { x: -Math.cos(az), z: -Math.sin(az) };
	const right = { x: Math.sin(az), z: -Math.cos(az) };
	const across = ({ x, z }: Seat): number => {
		const dx = x - camera.x;
		const dz = z - camera.z;
		return (dx * right.x + dz * right.z) / (dx * ahead.x + dz * ahead.z);
	};
	return table.seats
		.map((seat, place) => ({ place, across: across(seat) }))
		.sort((a, b) => a.across - b.across)
		.map(({ place }) => place);
}
