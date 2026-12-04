// The table every game is played at: where it stands and the ground it takes up, its seats, what
// stands at it, and the strip's shot of it, all placed from the plaza's layout.
import type { Seat } from './avatars/crowd';
import { facing } from './blend';
import {
	CHIP,
	ON_TABLE,
	onArm,
	onTable,
	POUF,
	SEATS_FACE,
	TABLE,
	TABLE_POT,
	type OnTable,
	type Spot,
} from './layout';
import type { Obstacle } from './nav/grid';
import type { Point, Shot } from './shot';

/** The plaza's tables, by the id the room's walks name them by: one, where every game is played. */
export type TableId = 'games';

/**
 * Something standing at a table that may come between the camera and a face, or take a tap, as a
 * box from the ground up to `high`, `hx` by `hz` metres to each side of (x, z), around it whole,
 * and turned `turn` radians round the vertical, as an object's rotation turns it.
 */
export interface Blocker {
	readonly x: number;
	readonly z: number;
	readonly hx: number;
	readonly hz: number;
	readonly high: number;
	readonly turn?: number;
}

export interface Table {
	readonly id: TableId;
	/** The middle of its top. */
	readonly at: Spot;
	/** The ground it takes up, which nobody walks into: its top, seen from above. */
	readonly footprint: Obstacle;
	/**
	 * Where its players sit, in one row round its far side, each facing the strip's camera: the
	 * middle first, which the strip frames best, then outward.
	 */
	readonly seats: readonly Seat[];
	/**
	 * What stands at it besides those seated, as its props draw it: its top and what stands on it.
	 * The close-up keeps it off the face of whom it's on, and a tap on it opens the table.
	 */
	readonly blockers: readonly Blocker[];
	/** The strip's shot of it, framed for a strip of STRIP_ASPECT (camera/strip.ts). */
	readonly strip: Shot;
}

const DEG = Math.PI / 180;

/** How many sit at the table: as many as a game seats. */
export const SEATS = 12;

/**
 * How far apart its seats stand along its row, in metres: an avatar's width and enough more that
 * the arms of neighbours, at their sides as they sit (ARM.seated), never touch, as they sway and
 * breathe; and one pointing raises an arm over a neighbour's shoulder. The two in the middle, who
 * face the same way, are the closest: further round, the row's curve turns neighbours from each
 * other, and their arms pass one before the other.
 */
const SPACING = 1;

/** How far out from the edge of its top each seat stands, in metres: an avatar sitting up to it. */
const SEAT_ROOM = 0.55;

/**
 * How much further out the row eases round the table's sides, in metres, at its last seats, and less
 * the nearer its middle, as the square of how far along. Round there, the row comes toward the
 * camera, so that from high, as in a tall column, or from near, as in a box over a sheet, one sat
 * there would cover the face of the next one in: further out, they stand further apart across the
 * camera's view.
 */
const SIDE_ROOM = 0.2;

/**
 * How much further out still the seats at the row's two ends stand, in metres. There the row has
 * come furthest round toward the camera, and from nearer and higher, as in a computer's column or
 * on a wide band, one sat there would cover an eye of the one beside them.
 */
const END_ROOM = 0.2;

/** The offsets of `count` places in a row from its middle, the middle ones first, then outward. */
function middleOut(count: number): number[] {
	const offsets = Array.from({ length: count }, (_, i) => i - (count - 1) / 2);
	return offsets.sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
}

/**
 * The seats round the table's curve, SPACING apart, the middle first, each a pouf facing SEATS_FACE:
 * on its open side, toward the strip's camera. Round its sides they ease out from the table, and
 * the two at its ends stand a little further out still.
 */
function row(): Seat[] {
	const along = TABLE.radius + TABLE.half + SEAT_ROOM;
	const step = SPACING / along / DEG;
	const end = (SEATS - 1) / 2;
	return middleOut(SEATS).map((offset) => {
		const angle = (TABLE.middle + offset * step) * DEG;
		// From 0 beside the middle to 1 at the ends.
		const round = (Math.abs(offset) - 0.5) / (end - 0.5);
		const r = along + SIDE_ROOM * round ** 2 + (Math.abs(offset) === end ? END_ROOM : 0);
		const x = TABLE.centre.x + Math.cos(angle) * r;
		const z = TABLE.centre.z + Math.sin(angle) * r;
		return { x, z, facing: facing(x, z, SEATS_FACE.x, SEATS_FACE.z), height: POUF.sit };
	});
}

/** A blocker `hx` by `hz` metres to each side of `at`, `high` metres high, turned `turn`. */
const blocker = (at: Spot, hx: number, hz: number, high: number, turn = 0): Blocker => ({
	x: at.x,
	z: at.z,
	hx,
	hz,
	high,
	turn,
});

/** How many boxes its curve is taken in by: short enough that they hug it. */
const PIECES = 28;

/** Its arms' sides: the left one's, and the right one's. */
const SIDES = [-1, 1] as const;

/**
 * Its top, as boxes along its curve, each turned with it, and one along each arm: what a tap opens
 * the table by, and what the close-up looks over, hugging it.
 */
function top(): Blocker[] {
	const span = (2 * TABLE.sweep) / PIECES;
	// Each as long as its outer edge, so that they leave no gap there.
	const length = 2 * (TABLE.radius + TABLE.half) * Math.sin((span / 2) * DEG);
	const pieces = Array.from({ length: PIECES }, (_, i) => {
		const angle = (TABLE.middle - TABLE.sweep + (i + 0.5) * span) * DEG;
		// A box's own x runs along the curve: turned so, as an object's rotation turns it.
		const turn = -Math.atan2(Math.cos(angle), -Math.sin(angle));
		const at = onTable({ round: -TABLE.sweep + (i + 0.5) * span, out: 0 });
		return blocker(at, length / 2, TABLE.half, TABLE.top, turn);
	});
	const arms = SIDES.map((side) =>
		blocker(onArm(side, TABLE.arm / 2), TABLE.half, TABLE.arm / 2, TABLE.top),
	);
	return [...pieces, ...arms];
}

/**
 * A blocker on the table's top, `hx` by `hz`, `high` over it, at `on`, turned `turn` from the way
 * the table's curve runs there.
 */
const onTop = (on: OnTable, hx: number, hz: number, high: number, turn = 0): Blocker =>
	blocker(onTable(on), hx, hz, TABLE.top + high, turn - on.round * DEG);

/** What stands on its top, as its props draw it (props/table.ts, props/plainTop.ts). */
function standing(): Blocker[] {
	const { envelope, paper, tile, chips } = ON_TABLE;
	return [
		// Tilted up toward the plaza, the wheel reaches further from its foot toward the seats than
		// toward the hollow, so its box stands a little toward them. It goes up to its face, its rim's
		// top about a tap's margin over it, and leaves out the pointer: a box as tall as that, the
		// table's tallest, would take a tap on the ground just behind the table from a phone.
		onTop({ ...ON_TABLE.wheel, out: ON_TABLE.wheel.out + 0.014 }, 0.27, 0.23, 0.3),
		onTop(envelope, 0.18, 0.13, 0.03, envelope.turn),
		onTop(paper, 0.19, 0.14, 0.04, paper.turn),
		onTop(tile, 0.13, 0.14, 0.07, tile.turn),
		onTop(ON_TABLE.buzzer, 0.14, 0.14, 0.15),
		onTop(ON_TABLE.ten, 0.09, 0.11, 0.25),
		onTop(ON_TABLE.paddles, 0.19, 0.17, 0.03),
		onTop(ON_TABLE.cards, 0.19, 0.17, 0.03),
		onTop(chips, CHIP.radius, CHIP.radius, 0.02 + chips.count * CHIP.step),
		...ON_TABLE.pots.map(({ side, along, plant }) =>
			blocker(onArm(side, along), TABLE_POT.radius, TABLE_POT.radius, TABLE.top + TABLE_POT[plant]),
		),
	];
}

/**
 * Where the strip looks from: low, long and narrow, from its open side, at its row of seats, as near
 * as leaves about 1.15 m beside its outermost ones on a strip of STRIP_ASPECT (camera/strip.ts): a
 * party framed alone keeps as much room beside it, so that any more would show it smaller.
 */
function stripShot(seats: readonly Seat[]): Shot {
	const xs = seats.map((s) => s.x);
	const zs = seats.map((s) => s.z);
	const target: Point = {
		x: (Math.min(...xs) + Math.max(...xs)) / 2,
		y: 0.8,
		z: (Math.min(...zs) + Math.max(...zs)) / 2,
	};
	return { az: 90, el: 16, dist: 10.9, fov: 17.8, target, shift: [0, -0.42] };
}

const seats = row();

export const TABLES: readonly Table[] = [
	{
		id: 'games',
		at: onTable({ round: 0, out: 0 }),
		footprint: {
			kind: 'union',
			parts: [
				{
					kind: 'arc',
					x: TABLE.centre.x,
					z: TABLE.centre.z,
					r: TABLE.radius,
					half: TABLE.half,
					middle: TABLE.middle,
					sweep: TABLE.sweep,
				},
				...SIDES.map((side) => {
					const { x, z } = onArm(side, TABLE.arm / 2);
					return { kind: 'rect', x, z, hx: TABLE.half, hz: TABLE.arm / 2 } as const;
				}),
			],
		},
		seats,
		blockers: [...top(), ...standing()],
		strip: stripShot(seats),
	},
];

/** The table of `id`. */
export function tableOf(id: TableId): Table {
	const table = TABLES.find((t) => t.id === id);
	if (!table) throw new Error(`No table ${id} in the plaza`);
	return table;
}
