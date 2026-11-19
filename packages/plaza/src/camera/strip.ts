// The strip: a table's seats, all of them or those a party sits in, framed for the strip's shape.
// Along the top of the screen, it's long and narrow: as tall for its width as a phone's in portrait,
// it looks from as high as the column, so that the table's top shows under those seated, and as wide
// as a phone's turned sideways, from low. Shrunk to a slim band there, while a game needs the
// screen's height, it frames the faces of those seated, as big as the band lets them show.
// As a column at the left of a computer's screen, beside the game, it's tall, and frames the table
// in its middle from higher, those seated across its width, so that the table's curve opens up down
// it and the seats further back show over those in front.
import { MathUtils } from 'three';
import { NAME_HEIGHT } from '../avatars/body';
import type { Seat } from '../avatars/crowd';
import { BAND_NAME_SIZE, NAME_SIZE, nameTall } from '../labels';
import { NAME_GAP } from '../nameStack';
import { cameraPosition, fit, mixShots, type Point, type Shot } from '../shot';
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
 * Whether the camera's move at a table from a strip of shape `from` to one of shape `to`, as the host
 * changes shape along with it, goes from where it was as the host set off, held, to the new strip's
 * view as framed for the host's new shape (Director.shot's `toward`), as between the plaza and a
 * table: between the strip along the top and its band, whose shapes are near each other. Refit to
 * each shape on the way, its path turned back on a phone in portrait. Between the strip and a
 * computer's column, a shape about six times as wide as tall and one about half as wide, both refit:
 * held, the strip's view would zoom in on the table's middle and cut its outer seats off.
 */
export function framesAhead(from: StripShape, to: StripShape): boolean {
	return from.kind !== to.kind && from.kind !== 'column' && to.kind !== 'column';
}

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
 * The strip along the top: how wide its picture is now, in the host's CSS pixels; how many of them
 * at its top and its foot something covers, as the game screen's buttons over it and the rounded top
 * of the table's panel over a phone's strip, none when left out; how many of them each of the
 * interface's takes, which the names over those seated are set at, 1 when left out; and how wide and
 * tall the client lays the strip out, which its picture may be on its way to or from, as it shrinks
 * to the band or grows for the round's moment, its picture's own size now when left out.
 */
export interface StripCanvas {
	readonly width: number;
	readonly top?: number;
	readonly foot?: number;
	readonly scale?: number;
	readonly home?: { readonly width: number; readonly height: number };
}

/**
 * `view`, a strip's, framed in the part of the strip over what `strip` says covers its foot: what it
 * shows on a strip that part's shape, shown there, and under it more of the same picture, behind
 * what covers it. The part is worked out for the shape the view is framed for, as that many pixels
 * of a strip as wide, so that a move to the strip as the host changes shape, as sitting down, ends
 * where the strip frames it. What covers it takes MAX_COVER of the strip at the most.
 */
export function overFoot(view: View, strip: () => StripCanvas): View {
	return (aspect) => {
		const { foot = 0, width } = strip();
		const share = Math.min(MAX_COVER, (foot * aspect) / Math.max(1, width));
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
 * How high over their seat the band shows those seated from, in metres, looking from as low as the
 * table's own shot: under their mouth, so that their face shows whole, with where their arms rise
 * from to point. What's lower, the table mostly hides from that low anyway.
 */
export const BAND_LOW = 0.15;

/**
 * How high over their seat the strip along the top and its band show those seated up to, in metres:
 * the foot of the name over them, which hangs from their seat, and stays as they rise on their turn.
 */
export const BAND_HIGH = NAME_HEIGHT;

/** How tall the band the client lays out is, in CSS pixels. */
const BAND = 100;

/** The most names the strip along the top and its band stack over a face. */
export const BAND_ROWS = 3;

/**
 * How wide a long name is on the band, in CSS pixels, at the size it's set there, as "Juan Pablo"
 * or "Valentina": the band stacks names enough rows high that one this wide covers none of its
 * neighbours' over seats as far apart as the band shows them. The strip along the top sets its names
 * bigger, and a long name there is as much wider.
 */
export const LONG_NAME = 60;

/** The share of a strip `height` CSS pixels tall that `rows` of names set at `size` take. */
const nameRoom = (size: number, rows: number, height: number): number =>
	(rows * nameTall(size) + (rows - 1) * NAME_GAP + 1) / height;

/**
 * The share of the band's height it leaves over the highest name's foot for `rows` of names, set
 * at the band's size, stacked so that none covers another (nameStack.ts). A share rather than
 * metres: a band of many seats shows them smaller, and the names take more of a metre there. The
 * band and its names grow alike with the interface's scale, so the share holds at any.
 */
export const bandNameRoom = (rows: number): number => nameRoom(BAND_NAME_SIZE, rows, BAND);

/**
 * How much further apart than a long name needs, as a share of it, neighbours on the band stand
 * before it leaves the room of one row fewer: closer, it leaves some of that row's room too, the
 * more the closer they stand, so that a band growing to the whole screen and back, as for the round's
 * moment, never jumps from one room to the other.
 */
const ROWS_EASE = 0.3;

/**
 * How the names over those seated are set on a strip: their size; how tall a strip of `aspect` is,
 * in CSS pixels at the names' own scale; and how many of them at its top something covers, which the
 * first row of names keeps under.
 */
interface NameLook {
	readonly size: number;
	readonly height: (aspect: number) => number;
	readonly over?: () => number;
}

/**
 * The share of a strip of `aspect` it leaves over the highest name's foot, for the names set as
 * `names` says: as few rows of them as keep a long one clear of its neighbours', `apart` metres
 * apart, as far back as `back` says it stands with that room left, with `tanHalf` its field of view's
 * half, up and down. A narrow strip of many seats needs more, and every row it leaves them shows
 * those seated smaller. Just past what a row fewer needs, it eases from that row's room to the
 * fewer's. The first row keeps under what covers the strip's top, as the buttons over it, where the
 * names hang; those raised onto it may go up beside them, rather than show those seated smaller
 * still on a strip too short for both. The room takes no more than MAX_COVER of the strip.
 */
function namesRoom(
	names: NameLook,
	aspect: number,
	apart: number,
	tanHalf: number,
	back: (room: number) => number,
): number {
	const height = names.height(aspect);
	const long = (LONG_NAME * names.size) / BAND_NAME_SIZE;
	const over = names.over?.() ?? 0;
	// No more than MAX_COVER of the strip, so that a strip too short for the names, as one on its way
	// to another shape, still frames those seated.
	const room = (rows: number): number =>
		Math.min(
			MAX_COVER,
			Math.max(nameRoom(names.size, rows, height), nameRoom(names.size, 1, height) + over / height),
		);
	for (let rows = 1; rows < BAND_ROWS; rows++) {
		const pixels = (height * apart) / (2 * tanHalf * back(room(rows)));
		const past = (rows * pixels) / long - 1;
		if (past >= 0) {
			const k = Math.min(1, past / ROWS_EASE);
			return room(rows + 1) + (room(rows) - room(rows + 1)) * k;
		}
	}
	return room(BAND_ROWS);
}

/** The band's names: at the band's size, on a band of its height. */
const BAND_NAMES: NameLook = { size: BAND_NAME_SIZE, height: () => BAND };

/** How far apart neighbouring `values`, across the camera's view, stand, the nearest two. */
function nearestApart(values: readonly number[]): number {
	const sorted = [...values].sort((p, q) => p - q);
	return Math.min(...sorted.slice(1).map((value, i) => value - (sorted[i] ?? value)));
}

/**
 * The band's view of `table`, framing `seats` of it, all of them when left out: the faces of those
 * seated, from the side and as high as its strip looks from, with the strip's own lens across, so
 * that a band of any width bends them as little as the strip does. It aims at the middle of the
 * seats, and stands as far back as keeps each of them, with room for an arm out to point, within
 * the band's width, and their faces and the names over them, with room for the names' text, within
 * its height: on a band of a few seats, the height says how big they show, and on one of many, the
 * width. It looks from no higher than the strip's own shot: from higher, the table's top under them
 * takes the height their faces show in, which a band 100 px tall can't spare.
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
	const apart = nearestApart(across);
	return (aspect) => {
		const tanHalf = Math.min(widest, lens / aspect);
		/** How far back it stands with `room` of its height left over them for the names. */
		const back = (room: number): number =>
			Math.max(
				...tall.map(({ up: y, nearer }) => Math.abs(y) / (tanHalf * (1 - room)) + nearer),
				...wide.map(({ side, nearer }) => side / (tanHalf * aspect) + nearer),
			);
		const room = namesRoom(BAND_NAMES, aspect, apart, tanHalf, back);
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
 * How far across from someone seated the table's top before them reaches, in metres: half the way to
 * a neighbour, a metre apart; and how far before them, along the camera's view: past what a game puts
 * on the top they sit out from, on its half nearer its open side, short of its near edge.
 */
const REACH = 0.5;
const BEFORE = 1.3;

/** How many times it aims again at the middle of what it frames, each closer than the last. */
const SEATED_AIMS = 4;

/**
 * The view of `seats` of `table` from `elDeg` degrees up, those seated over its top, the names over
 * them set as `names` says: from the strip's side, with the strip's own lens across, so that a strip
 * of any width bends them as little as the strip does. It stands as far back as keeps each of them,
 * with room for an arm out to point, within the strip's width; and within its height, the names over
 * them, with room for the names' text, their faces, and under them the table's top right before each
 * of them, with what stands on it: on a strip of a few seats, the height says how big they show, and
 * on one of many, the width, and what it frames then stands at the strip's foot.
 */
function seatedView(table: Table, seats: readonly Seat[], names: NameLook, elDeg: number): View {
	const az = MathUtils.degToRad(table.strip.az);
	const el = MathUtils.degToRad(elDeg);
	// The camera's axes: across its view to the right on the ground, along it toward the camera on
	// the ground, toward it from where it aims, and up its picture.
	const right = { x: Math.sin(az), z: -Math.cos(az) };
	const across = ({ x, z }: { x: number; z: number }): number => x * right.x + z * right.z;
	const along = ({ x, z }: { x: number; z: number }): number => x * Math.cos(az) + z * Math.sin(az);
	const toward = {
		x: Math.cos(el) * Math.cos(az),
		y: Math.sin(el),
		z: Math.cos(el) * Math.sin(az),
	};
	const up = { x: -Math.sin(el) * Math.cos(az), y: Math.cos(el), z: -Math.sin(el) * Math.sin(az) };
	const middle = (values: readonly number[]): number =>
		(Math.min(...values) + Math.max(...values)) / 2;
	const a = middle(seats.map(across));
	const g = middle(seats.map(along));
	const heights = seats.map(({ height }) => height);
	const base = {
		x: a * right.x + g * Math.cos(az),
		y: (Math.min(...heights) + BAND_LOW + Math.max(...heights) + BAND_HIGH) / 2,
		z: a * right.z + g * Math.sin(az),
	};
	/** How far up the picture from the base `p` shows, and how much nearer the camera. */
	const place = (p: Point) => {
		const d = { x: p.x - base.x, y: p.y - base.y, z: p.z - base.z };
		return {
			up: d.x * up.x + d.y * up.y + d.z * up.z,
			nearer: d.x * toward.x + d.y * toward.y + d.z * toward.z,
		};
	};
	// The foot of the name over each, and their faces from under their mouths; and the table's top
	// right before each of them, with what stands on it: the corners of what stands at the table, at
	// its top, as far across from them as half the way to a neighbour, and no further before them
	// than BEFORE, and the table's top as far before them, as high as the lowest of those.
	const faces = seats.map(({ x, height, z }) => ({ x, y: height + BAND_LOW, z }));
	const tops = table.blockers.flatMap(({ x, z, hx, hz, high, turn = 0 }) =>
		[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => {
				// A box's own x and z, turned `turn` round the vertical, as an object's rotation turns it.
				const dx = sx * hx;
				const dz = sz * hz;
				return {
					x: x + dx * Math.cos(turn) + dz * Math.sin(turn),
					y: high,
					z: z - dx * Math.sin(turn) + dz * Math.cos(turn),
				};
			}),
		),
	);
	const before = faces.flatMap((face) => {
		const near = tops.filter((top) => {
			const ahead = along(top) - along(face);
			return Math.abs(across(top) - across(face)) <= REACH && ahead > 0 && ahead <= BEFORE;
		});
		if (near.length === 0) return [];
		const edge = {
			x: face.x + Math.cos(az) * BEFORE,
			y: Math.min(...near.map(({ y }) => y)),
			z: face.z + Math.sin(az) * BEFORE,
		};
		return [...near, edge];
	});
	const tall = [
		...seats.map(({ x, height, z }) => place({ x, y: height + BAND_HIGH, z })),
		...faces.map(place),
		...before.map(place),
	];
	const wide = seats.map(({ x, z }) => ({
		side: Math.abs(across({ x, z }) - a) + TALL_MARGIN,
		nearer: place({ x, y: base.y, z }).nearer,
	}));
	const nearest = Math.max(...tall.map(({ nearer }) => nearer)) + 0.1;
	const ups = tall.map(({ up: y }) => y);
	// The strip's lens across: as wide an angle as its shot takes on the strip it's framed for.
	const lens = Math.tan(MathUtils.degToRad(table.strip.fov) / 2) * STRIP_ASPECT;
	const widest = Math.tan(MathUtils.degToRad(MAX_FOV) / 2);
	const apart = nearestApart(seats.map(across));
	return (aspect) => {
		const tanHalf = Math.min(widest, lens / aspect);
		/**
		 * How far back it stands, and how far up its picture from the base it aims, with `room` of its
		 * height left over them for the names: as far back as what it frames needs, aimed at its middle,
		 * each aim from where the last one left it; then, where the strip's width keeps it further back
		 * than its height needs, aimed higher, so that what it frames stands at the strip's foot, and the
		 * room over the names grows, clear of what covers the strip's top.
		 */
		const solve = (room: number) => {
			// Whichever needs it further back, its height or its width, with no corner where one takes
			// over from the other as the strip changes shape: a corner would jolt the camera's move.
			const across = Math.max(
				...wide.map(({ side, nearer }) => side / (tanHalf * aspect) + nearer),
			);
			const back = (lift: number): number => {
				const tallest = Math.max(
					nearest,
					...tall.map((p) => Math.abs(p.up - lift) / (tanHalf * (1 - room)) + p.nearer),
				);
				return (tallest ** COLUMN_EASE + across ** COLUMN_EASE) ** (1 / COLUMN_EASE);
			};
			let lift = (Math.max(...ups) + Math.min(...ups)) / 2;
			let dist = back(lift);
			for (let i = 0; i < SEATED_AIMS; i++) {
				const shown = tall.map((p) => (p.up - lift) / ((dist - p.nearer) * tanHalf));
				lift += ((Math.max(...shown) + Math.min(...shown)) / 2) * dist * tanHalf;
				dist = back(lift);
			}
			for (let i = 0; i < SEATED_AIMS; i++) {
				const shown = tall.map((p) => (p.up - lift) / ((dist - p.nearer) * tanHalf));
				const low = Math.min(...shown);
				const lowest = tall[shown.indexOf(low)];
				if (!lowest) break;
				lift += (low + 1 - room) * (dist - lowest.nearer) * tanHalf;
			}
			return { dist, lift };
		};
		const room = namesRoom(names, aspect, apart, tanHalf, (r) => solve(r).dist);
		const { dist, lift } = solve(room);
		return {
			az: table.strip.az,
			el: elDeg,
			dist,
			fov: MathUtils.radToDeg(2 * Math.atan(tanHalf)),
			target: { x: base.x + up.x * lift, y: base.y + up.y * lift, z: base.z + up.z * lift },
			// Down by the room for the names, which the picture keeps over what it frames.
			shift: [0, -room],
		};
	};
}

/**
 * The strip's shapes, width over height, as tall for their width as a phone's in portrait, or taller,
 * which look from high; and as wide as a phone's turned sideways, or wider, which look from as low as
 * the table's own shot. Between them it eases from one to the other.
 */
const PITCH_HIGH_UP_TO = 2.8;
const PITCH_LOW_FROM = 7.2;

/**
 * How far a strip of `aspect`, width over height, looks from high: from 0, as low as the table's own
 * shot, to 1, as high as the column, easing in and out between, with no corner.
 */
export function pitchOf(aspect: number): number {
	const t = MathUtils.clamp((PITCH_LOW_FROM - aspect) / (PITCH_LOW_FROM - PITCH_HIGH_UP_TO), 0, 1);
	return t * t * (3 - 2 * t);
}

/**
 * `low` on a strip as wide as a phone's turned sideways, `high` on one as tall for its width as a
 * phone's in portrait, and between them, the one blended into the other as far as pitchOf says.
 */
function pitched(low: View, high: View): View {
	return (aspect) => {
		const k = pitchOf(aspect);
		if (k <= 0) return low(aspect);
		if (k >= 1) return high(aspect);
		return mixShots(low(aspect), high(aspect), k);
	};
}

/**
 * How wide a strip along the top the client lays out is, in CSS pixels, where the view isn't told: a
 * phone's in portrait.
 */
const STRIP_WIDTH = 390;

/**
 * The wide strip's view of `table` at it, framing `seats` of it, all of them when left out, on the
 * strip `strip` says: on a strip as tall for its width as a phone's in portrait, those seated over
 * the table's top from as high as the column looks (COLUMN_EL, seatedView), the names over them set at
 * the strip's size, the first row of them under what covers the strip's top; and on one as wide as a
 * phone's turned sideways, the strip's own shot of them (stripView), as short as it is. The strip's
 * height is worked out from its width, which it keeps as it changes shape, for the shape it's framed
 * for.
 */
export function wideView(
	table: Table,
	seats: readonly Seat[] = table.seats,
	strip: () => StripCanvas = () => ({ width: STRIP_WIDTH }),
): View {
	const names: NameLook = {
		size: NAME_SIZE,
		height: (aspect) => {
			const { width, home, scale = 1 } = strip();
			return Math.max(1, (home?.width ?? width) / aspect / scale);
		},
		over: () => {
			const { top = 0, scale = 1 } = strip();
			return top / scale;
		},
	};
	const framed = pitched(stripView(table, seats), seatedView(table, seats, names, COLUMN_EL));
	return (aspect) => {
		// Framed for the part of the strip over its foot as the client lays it out, and refit to the
		// picture's shape as the table's own shot is, so that the strip on its way to the band, or
		// back from the round's moment, frames what it frames on the strip, rather than a strip of
		// each shape on the way, whose names would take a greater share of it the shorter it was.
		const { home, foot = 0 } = strip();
		const shape = home ? home.width / Math.max(1, home.height - foot) : aspect;
		return fit(framed(shape), shape, aspect, MAX_FOV);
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
