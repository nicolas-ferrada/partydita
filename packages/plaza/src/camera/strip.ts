// The strip: a table's seats, all of them or those a party sits in, framed for the strip's shape.
// Along the top of the screen, it's low, long and narrow. Shrunk to a slim band there, while a game
// needs the screen's height, it frames the faces of those seated, as big as the band lets them show.
// As a column at the left of a computer's screen, beside the game, it's tall, and frames the table
// in its middle from higher, those seated across its width, so that the table's curve opens up down
// it and the seats further back show over those in front.
import { MathUtils } from 'three';
import { NAME_HEIGHT } from '../avatars/body';
import type { Seat } from '../avatars/crowd';
import { BAND_NAME_SIZE, NAME_SIZE, nameTall } from '../labels';
import { NAME_GAP } from '../nameStack';
import { cameraPosition, fit, type Point, type Shot } from '../shot';
import type { Table } from '../tables';
import type { View } from './director';
import { MAX_COVER } from './frame';

/**
 * The strip the client lays out at a table: wide along the top of the screen, a slim band there
 * while a game needs the screen's height, or a column the screen's height at its left, beside the
 * game.
 */
export type StripShape =
	{ readonly kind: 'wide' } | { readonly kind: 'band' } | { readonly kind: 'column' };

/**
 * The tables' strip shots are framed for a strip this shape, 1440 by 400 pixels: tall enough for
 * those seated and the names stacked over them, which a strip wider than this shape keeps, as a
 * phone turned sideways.
 */
export const STRIP_ASPECT = 1440 / 400;

/** The widest a strip's shot opens on a narrower strip, in degrees, before it steps back. */
const MAX_FOV = 30;

/** The column's field of view, in degrees: no wider than the strip's, so nothing bends. */
const TALL_FOV = MAX_FOV;

/**
 * How far above and below where it aims the column shows at least, in metres: those seated in front
 * with the ground under them, and those further back with their names over them. On a column too
 * wide for its seats to fill its width, as it grows to the whole screen for the round's moment, this
 * keeps them in.
 */
const TALL_HALF_HEIGHT = 1.5;

/**
 * How high the column looks from, in degrees: well over the strip, as a tall column has height to
 * spare. From there, the table's curve opens up down the picture, those at its ends lower than those
 * round its middle, so that their names stack less over each other; and those further back show over
 * those in front, and over what stands on the table.
 */
const COLUMN_EL = 34;

/**
 * How much of the column's height, as a share of half of it, the column keeps clear at its top and
 * foot past what it frames, where the column is short for it.
 */
const COLUMN_EDGE = 0.06;

/**
 * How far past the outermost seats the band and the column show, to each side, in metres: half an
 * avatar with an arm out to point. The names over them are kept within the picture as they're
 * placed (nameStack.ts).
 */
export const TALL_MARGIN = 0.6;

/** How high the column aims, in metres: about the middle of a seated avatar and its name. */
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
 * How many CSS pixels at the foot of a strip `width` wide something covers, as the rounded top of the
 * table's panel over a phone's strip.
 */
export interface StripFoot {
	readonly pixels: number;
	readonly width: number;
}

/**
 * `view`, a strip's, framed in the part of the strip over what `foot` says covers its foot: what it
 * shows on a strip that part's shape, shown there, and under it more of the same picture, behind
 * what covers it. The part is worked out for the shape the view is framed for, as that many pixels
 * of a strip as wide, so that a move to the strip as the host changes shape, as sitting down, ends
 * where the strip frames it. What covers it takes MAX_COVER of the strip at the most.
 */
export function overFoot(view: View, foot: () => StripFoot): View {
	return (aspect) => {
		const { pixels, width } = foot();
		const share = Math.min(MAX_COVER, (pixels * aspect) / Math.max(1, width));
		if (!(share > 0)) return view(aspect);
		const part = 1 - share;
		const shot = view(aspect / part);
		const tanHalf = Math.tan(MathUtils.degToRad(shot.fov) / 2);
		return {
			...shot,
			fov: MathUtils.radToDeg(2 * Math.atan(tanHalf / part)),
			shift: [shot.shift[0], part * shot.shift[1] + share],
		};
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
 * metres: a band of many seats shows them smaller, and the names take more of a metre there. The
 * band and its names grow alike with the interface's scale, so the share holds at any.
 */
export const bandNameRoom = (rows: number): number =>
	(rows * nameTall(BAND_NAME_SIZE) + (rows - 1) * NAME_GAP + 1) / BAND;

/**
 * How much further apart than a long name needs, as a share of it, neighbours on the band stand
 * before it leaves the room of one row fewer: closer, it leaves some of that row's room too, the
 * more the closer they stand, so that a band growing to the whole screen and back, as for the round's
 * moment, never jumps from one room to the other.
 */
const ROWS_EASE = 0.3;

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
 * How tall the room for the names stacked over the seats the column frames is, in CSS pixels at the
 * interface's own size: a row of names for each, and BAND_ROWS at the most, which keep a table of
 * twelve's whole across the column's width.
 */
const columnNameRoom = (seats: number): number => {
	const rows = Math.min(BAND_ROWS, seats);
	return rows * nameTall(NAME_SIZE) + (rows - 1) * NAME_GAP;
};

/**
 * How tall the canvas a view frames for is, in CSS pixels, and how many of them each of the
 * interface's takes, as on a big screen, where the names over the seats are set that many times
 * bigger (labels.ts): 1 when left out.
 */
export interface CanvasSize {
	readonly height: number;
	readonly scale?: number;
}

/**
 * How tall a column the client lays out is, in CSS pixels, where the view isn't told: about a
 * laptop's screen's, where a share of it is the room for the names.
 */
const COLUMN_HEIGHT = 720;

/** How many times it halves the distances it looks for the least one in: under a millimetre. */
const COLUMN_STEPS = 24;
/** The most times the search doubles its far end, a guard: a few reach any table's distance. */
const COLUMN_DOUBLINGS = 32;

/** How many times it aims again at the middle of what it frames, each closer than the last. */
const COLUMN_AIMS = 4;

/**
 * How sharply the column takes the further of the distances its width and its height need: the
 * higher, the closer to the further alone, but for a softer corner where they meet, a little
 * further back there.
 */
const COLUMN_EASE = 8;

/**
 * Where `seats` of `table`, and the part of its top before them, show in the column's picture,
 * looking from `az` degrees round and `el` up at `target`: for each point, how far up its picture and
 * across it from where it aims, and how much nearer the camera, in metres.
 */
function columnPoints(table: Table, seats: readonly Seat[], az: number, el: number, target: Point) {
	const a = MathUtils.degToRad(az);
	const e = MathUtils.degToRad(el);
	const right = { x: Math.sin(a), z: -Math.cos(a) };
	const toward = { x: Math.cos(e) * Math.cos(a), y: Math.sin(e), z: Math.cos(e) * Math.sin(a) };
	const up = { x: -Math.sin(e) * Math.cos(a), y: Math.cos(e), z: -Math.sin(e) * Math.sin(a) };
	const place = (x: number, y: number, z: number) => {
		const p = { x: x - target.x, y: y - target.y, z: z - target.z };
		return {
			across: p.x * right.x + p.z * right.z,
			up: p.x * up.x + p.y * up.y + p.z * up.z,
			nearer: p.x * toward.x + p.y * toward.y + p.z * toward.z,
		};
	};
	// The seats' feet, and the foot of the names over them, which stack up from there.
	const feet = seats.map(({ x, z }) => place(x, 0, z));
	const names = seats.map(({ x, height, z }) => place(x, height + NAME_HEIGHT, z));
	// The table's top before them, as far across as they sit, to the ground: its ends come round
	// toward the camera, and show under them.
	const span = feet.map(({ across }) => across);
	const lo = Math.min(...span) - TALL_MARGIN;
	const hi = Math.max(...span) + TALL_MARGIN;
	const before = table.blockers.flatMap(({ x, z, hx, hz, turn = 0 }) => {
		const corners = [-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => {
				// A box's own x and z, turned `turn` round the vertical, as an object's rotation turns it.
				const dx = sx * hx;
				const dz = sz * hz;
				return place(
					x + dx * Math.cos(turn) + dz * Math.sin(turn),
					0,
					z - dx * Math.sin(turn) + dz * Math.cos(turn),
				);
			}),
		);
		return corners.filter(({ across }) => across >= lo && across <= hi);
	});
	return { feet, names, before, up };
}

/**
 * The column's view of `table`, framing `seats` of it, all of them when left out: from the side its
 * strip looks from, higher, so that the table's curve opens up in the column's height, those seated
 * round its far side showing over its top and over each other, and the names over each row of them
 * clear of the next; aimed across at the middle of their row, and as far back as keeps them all
 * across the column's width, with room for an arm out to point, and in its height, those seated
 * whole with the table's top before them and the room for their names over them, which `canvas`
 * says the column's height in CSS pixels, and the names' scale, to work out: on a big screen, as
 * big a share of it as at the interface's own size. It aims up or down its picture so that all of
 * that stands in its middle, rather than moving the picture, so that the move from the strip turns
 * the camera evenly.
 */
export function columnView(
	table: Table,
	seats: readonly Seat[] = table.seats,
	canvas: () => CanvasSize = () => ({ height: COLUMN_HEIGHT }),
): View {
	const az = table.strip.az;
	const el = COLUMN_EL;
	const tanHalf = Math.tan(MathUtils.degToRad(TALL_FOV) / 2);
	const row = rowOf(seats, az, el);
	const middle = { x: row.middle.x, y: TALL_AIM, z: row.middle.z };
	const { feet, names, before, up } = columnPoints(table, seats, az, el, middle);
	const lows = [...feet, ...before];
	// Just behind the nearest of them: no nearer than that frames them all.
	const nearest = Math.max(...[...names, ...lows].map(({ nearer }) => nearer)) + 0.1;
	const room = columnNameRoom(seats.length);
	/**
	 * How far up the picture a point shows from `dist` back, aimed `lift` metres up the picture from
	 * the middle of their row, from -1 at its foot to 1 at its top.
	 */
	const upAt = (dist: number, lift: number, p: { up: number; nearer: number }): number =>
		(p.up - lift) / ((dist - p.nearer) * tanHalf);
	/** How far up the picture the highest name's foot and the lowest foot show. */
	const reach = (dist: number, lift: number) => ({
		top: Math.max(...names.map((p) => upAt(dist, lift, p))),
		foot: Math.min(...lows.map((p) => upAt(dist, lift, p))),
	});
	/** Across the column's width, with room for an arm out to point beside the outermost. */
	const across = (aspect: number): number =>
		Math.max(
			TALL_HALF_HEIGHT / tanHalf,
			...row.seats.map(({ side, nearer }) => (side + TALL_MARGIN) / (tanHalf * aspect) + nearer),
		);
	return (aspect) => {
		// The names' room as a share of the picture's height, from -1 to 1: at most half of what the
		// picture frames, so that something further back always fits, however short the column, as
		// one squeezed for a frame as the window turns short at a table, which would otherwise search
		// forever for a distance that fits.
		const { height, scale = 1 } = canvas();
		const nameRoom = Math.min((2 * room * scale) / Math.max(1, height), 1 - COLUMN_EDGE);
		/** As far back as it all fits, aimed `lift` up: further than `across` where it lacks height. */
		const back = (lift: number): number => {
			const fits = (dist: number): boolean => {
				const { top, foot } = reach(dist, lift);
				return top - foot + nameRoom <= 2 * (1 - COLUMN_EDGE);
			};
			// The least distance its height takes, found by halving, from just behind the nearest.
			let near = nearest;
			let far = nearest + 1;
			for (let i = 0; i < COLUMN_DOUBLINGS && !fits(far); i++) far *= 2;
			for (let i = 0; i < COLUMN_STEPS; i++) {
				const half = (near + far) / 2;
				if (fits(half)) far = half;
				else near = half;
			}
			// Whichever needs it further back, its width or its height, with no corner where one
			// takes over from the other as the column changes shape, as it grows to the whole screen
			// for the round's moment: a corner would jolt the camera's move.
			const width = across(aspect);
			return (width ** COLUMN_EASE + far ** COLUMN_EASE) ** (1 / COLUMN_EASE);
		};
		// Aimed as far up as stands what it frames in the middle: each step aims where the last one
		// left its middle, and a few settle it well under a pixel.
		let lift = 0;
		let dist = back(lift);
		for (let i = 0; i < COLUMN_AIMS; i++) {
			const { top, foot } = reach(dist, lift);
			lift += ((top + nameRoom + foot) / 2) * dist * tanHalf;
			dist = back(lift);
		}
		return {
			az,
			el,
			dist,
			fov: TALL_FOV,
			target: { x: middle.x + up.x * lift, y: middle.y + up.y * lift, z: middle.z + up.z * lift },
			shift: [0, 0],
		};
	};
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
