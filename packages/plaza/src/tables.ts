// The tables players sit at: where each stands and the ground it takes up, its seats, and the
// strip's shot of it, all placed from the plaza's layout.
import type { Seat } from './avatars/crowd';
import { plankGround, planksOf, type Plank } from './benches';
import { facing } from './blend';
import {
	CHIP,
	IMPOSTOR,
	IMPOSTOR_POST,
	TRIVIA,
	TRIVIA_BUTTON,
	TUTTI,
	TUTTI_A,
	TUTTI_BOWL,
	TUTTI_HOURGLASS,
	TUTTI_MELON,
	TUTTI_N,
	TUTTI_TILE,
	TWENTY_ONE,
	TWENTY_ONE_CHIPS,
	type Spot,
} from './layout';
import type { Obstacle } from './nav/grid';
import type { Point, Shot } from './shot';

export type TableId = 'impostor' | 'tutti' | 'trivia' | 'twentyOne';

/**
 * Something standing at a table that may come between the camera and a face, as a box from the
 * ground up to `high`, `hx` by `hz` metres to each side of (x, z), around it whole.
 */
export interface Blocker {
	readonly x: number;
	readonly z: number;
	readonly hx: number;
	readonly hz: number;
	readonly high: number;
}

export interface Table {
	readonly id: TableId;
	readonly at: Spot;
	/** The ground it takes up, which nobody walks into: the table's own. */
	readonly footprint: Obstacle;
	/**
	 * Where its players sit, all on the side the strip shows, facing its camera, in two rows: those
	 * nearest the table, the middle first, which the strip frames best, then outward, and then those
	 * behind them, the same way. A seat may stand within the footprint, as on a bench, and each of
	 * the back row's stands on its own bench: the last step of the walk there goes in, from free
	 * ground and past no other bench.
	 */
	readonly seats: readonly Seat[];
	/** Those of its seats behind the others, on benches of their own. */
	readonly backRow: readonly Seat[];
	/** The planks of the back row's benches, one under each of its seats (benches.ts). */
	readonly planks: readonly Plank[];
	/** The ground the back row's benches take up, which nobody walks into either. */
	readonly benches: readonly Obstacle[];
	/**
	 * What stands at it besides those seated, as its props draw it, which the close-up keeps off the
	 * face of whom it's on: its top and what stands on it, and anything tall beside it.
	 */
	readonly blockers: readonly Blocker[];
	/** The strip's shot of it, framed for a strip of STRIP_ASPECT (camera/strip.ts). */
	readonly strip: Shot;
}

const DEG = Math.PI / 180;

/** The offsets of `count` places in a row from its middle, the middle ones first, then outward. */
function middleOut(count: number): number[] {
	const offsets = Array.from({ length: count }, (_, i) => i - (count - 1) / 2);
	return offsets.sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
}

/**
 * `count` seats `spacing` degrees apart around a table, on an oval `rx` by `rz` metres, centred on
 * `middle` degrees as a shot's azimuth counts them (0 toward +x, 90 toward +z), each facing the
 * table's middle.
 */
function arc(
	at: Spot,
	rx: number,
	rz: number,
	middle: number,
	spacing: number,
	count: number,
): Seat[] {
	return middleOut(count).map((offset) => {
		const angle = (middle + offset * spacing) * DEG;
		const x = at.x + Math.cos(angle) * rx;
		const z = at.z + Math.sin(angle) * rz;
		return { x, z, facing: facing(x, z, at.x, at.z), height: 0 };
	});
}

/**
 * How high a back row's bench holds those on it, behind those seated on the ground, in metres: high
 * enough that their faces show over the heads before them, from the strip's side, and no higher, as
 * the names over those heads would fall on their faces.
 */
const BACK_ROW = 0.42;

/** A seat on a table's back row at (x, z), `height` high, facing the table's middle. */
const backSeat = (at: Spot, x: number, z: number, height: number): Seat => ({
	x,
	z,
	facing: facing(x, z, at.x, at.z),
	height,
});

/**
 * Seats on a table's back row, on an oval `rx` by `rz` metres around it, each of `offsets` degrees
 * to either side of `middle` degrees, in that order, BACK_ROW high.
 */
function backArc(
	at: Spot,
	rx: number,
	rz: number,
	middle: number,
	offsets: readonly number[],
): Seat[] {
	return offsets.flatMap((offset) =>
		[-offset, offset].map((side) => {
			const angle = (middle + side) * DEG;
			return backSeat(at, at.x + Math.cos(angle) * rx, at.z + Math.sin(angle) * rz, BACK_ROW);
		}),
	);
}

/**
 * Seats on a table's back row, at each of `places` from its middle, (x, z) in metres, and at its
 * mirror image across the table, in that order, `height` high.
 */
function backPlaces(
	at: Spot,
	places: readonly (readonly [number, number])[],
	height: number,
): Seat[] {
	return places.flatMap(([dx, dz]) =>
		[-dx, dx].map((x) => backSeat(at, at.x + x, at.z + dz, height)),
	);
}

/** A table's seats, those nearest it first, its back row, and its back row's benches. */
function rows(front: readonly Seat[], back: readonly Seat[]) {
	const planks = planksOf(back);
	return {
		seats: [...front, ...back],
		backRow: back,
		planks,
		benches: planks.flatMap(plankGround),
	};
}

/**
 * `count` seats `spacing` metres apart along a bench `dz` metres before or behind a table's
 * middle, `height` high, each facing across the table.
 */
function bench(at: Spot, dz: number, spacing: number, count: number, height: number): Seat[] {
	// Toward +z from behind the table, toward -z from before it.
	const across = dz < 0 ? 0 : Math.PI;
	return middleOut(count).map((offset) => ({
		x: at.x + offset * spacing,
		z: at.z + dz,
		facing: across,
		height,
	}));
}

/** A blocker `hx` by `hz` metres to each side of `at`, `high` metres high. */
const blocker = (at: Spot, hx: number, hz: number, high: number): Blocker => ({
	x: at.x,
	z: at.z,
	hx,
	hz,
	high,
});

/**
 * Blockers around a round or oval top `rx` by `rz` metres around `at`, `high` metres high: three
 * boxes, one long each way and one square, which take it in whole and little round it, where one
 * box would put its corners under the faces of those seated round it.
 */
const round = (at: Spot, rx: number, rz: number, high: number): Blocker[] => [
	blocker(at, rx, 0.55 * rz, high),
	blocker(at, 0.55 * rx, rz, high),
	blocker(at, 0.84 * rx, 0.84 * rz, high),
];

const post = (IMPOSTOR_POST.deg * Math.PI) / 180;

/** How high the picnic table's back bench holds those on it, in metres (props/tutti.ts). */
const TUTTI_BENCH = 0.3;

/**
 * How high the bench behind the picnic table's holds those on it, in metres: a little over it, as
 * every back row sits over the row before it.
 */
const TUTTI_BACK = TUTTI_BENCH + 0.3;

/**
 * The strip's framing of a table, from `az` degrees around `target` and `el` above it: low, long
 * and narrow.
 */
const stripShot = (az: number, target: Point, el = 16): Shot => ({
	az,
	el,
	dist: 8.4,
	fov: 17.8,
	target,
	shift: [0, -0.3],
});

export const TABLES: readonly Table[] = [
	{
		id: 'impostor',
		at: IMPOSTOR,
		footprint: { kind: 'circle', x: IMPOSTOR.x, z: IMPOSTOR.z, r: 1.0 },
		// Six around the far side, six on two curved benches behind them, either side of the lamp
		// post, and the camera from the front right.
		...rows(
			arc(IMPOSTOR, 1.75, 1.75, 199.5, 33, 6),
			backArc(IMPOSTOR, 2.6, 2.6, 199.5, [21, 42, 63]),
		),
		// The round table, the mask and the envelopes on it, and the lamp's post.
		blockers: [
			...round(IMPOSTOR, 0.93, 0.93, 0.55),
			blocker(
				{
					x: IMPOSTOR.x + Math.cos(post) * IMPOSTOR_POST.r,
					z: IMPOSTOR.z + Math.sin(post) * IMPOSTOR_POST.r,
				},
				0.08,
				0.08,
				2.55,
			),
		],
		strip: stripShot(20, { x: IMPOSTOR.x - 0.5, y: 0.8, z: IMPOSTOR.z }),
	},
	{
		id: 'tutti',
		at: TUTTI,
		footprint: { kind: 'rect', x: TUTTI.x, z: TUTTI.z, hx: 1.8, hz: 0.95 },
		// Four on the picnic table's back bench; behind them, four on a higher bench, parted in the
		// middle for the way to the picnic's, a corner each side and an end of the table each side;
		// and the camera from the front, high enough to see over the letter tiles standing on the
		// table.
		...rows(bench(TUTTI, -0.85, 0.85, 4, TUTTI_BENCH), [
			...backPlaces(
				TUTTI,
				[
					[1.0, -1.8],
					[1.85, -1.75],
				],
				TUTTI_BACK,
			),
			...backPlaces(
				TUTTI,
				[
					[2.9, -1.1],
					[2.25, 0],
				],
				BACK_ROW,
			),
		]),
		// The picnic, the letter tiles, the fruit bowl and the melon on it, the big tile leaning
		// before it, and the hourglass.
		blockers: [
			blocker(TUTTI, 1.7, 0.45, 0.5),
			blocker(TUTTI_A, 0.26, 0.08, 1.04),
			blocker(TUTTI_N, 0.26, 0.09, 1.04),
			blocker(TUTTI_BOWL, 0.3, 0.3, 0.97),
			blocker(TUTTI_MELON, 0.23, 0.06, 0.94),
			blocker(TUTTI_TILE, 0.33, 0.2, 0.7),
			blocker(TUTTI_HOURGLASS, 0.4, 0.4, 1.18),
		],
		strip: stripShot(90, { x: TUTTI.x, y: 0.8, z: TUTTI.z - 0.9 }, 26),
	},
	{
		id: 'trivia',
		at: TRIVIA,
		footprint: { kind: 'circle', x: TRIVIA.x, z: TRIVIA.z, r: 0.8 },
		// Six behind the podium and six on benches behind them, clear of the stage and of the walk
		// around the fountain, and the camera from the front right.
		...rows(arc(TRIVIA, 1.55, 1.55, 258, 33, 6), backArc(TRIVIA, 2.4, 2.4, 258, [20, 40, 60])),
		// The podium and its button.
		blockers: [blocker(TRIVIA, 0.61, 0.36, 0.51), blocker(TRIVIA_BUTTON, 0.22, 0.22, 0.74)],
		strip: stripShot(78, { x: TRIVIA.x - 0.2, y: 0.8, z: TRIVIA.z - 0.46 }),
	},
	{
		id: 'twentyOne',
		at: TWENTY_ONE,
		footprint: { kind: 'rect', x: TWENTY_ONE.x, z: TWENTY_ONE.z, hx: 1.35, hz: 0.85 },
		// Six around the oval's far side and six on benches behind them, parted in the middle for the
		// way to those before them, and the camera from the front.
		...rows(
			arc(TWENTY_ONE, 1.95, 1.45, 270, 31, 6),
			backArc(TWENTY_ONE, 2.95, 2.35, 270, [22, 50, 70]),
		),
		// The card table, the cards on it and the chips stacked on it.
		blockers: [
			...round(TWENTY_ONE, 1.32, 0.82, 0.51),
			...TWENTY_ONE_CHIPS.map(({ at, count }) =>
				blocker(at, CHIP.radius, CHIP.radius, 0.5 + count * CHIP.step),
			),
		],
		strip: stripShot(90, { x: TWENTY_ONE.x, y: 0.8, z: TWENTY_ONE.z - 0.4 }),
	},
];

/** The table of `id`. */
export function tableOf(id: TableId): Table {
	const table = TABLES.find((t) => t.id === id);
	if (!table) throw new Error(`No table ${id} in the plaza`);
	return table;
}
