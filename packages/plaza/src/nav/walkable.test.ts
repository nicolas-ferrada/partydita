import { describe, expect, it } from 'vitest';
import { BODY_RADIUS } from '../avatars/body';
import { P } from '../kit/palette';
import { FOUNTAIN, LAWN_HEIGHT, onArm, onTable, PROPS, STAGE, TABLE, type Prop } from '../layout';
import { createRandom } from '../random';
import { distanceTo } from '../reach';
import { TABLES } from '../tables';
import { pathLength } from './along';
import { createNavGrid, type Bounds, type NavGrid, type Obstacle, type Point } from './grid';
import {
	BASIN,
	BOUNDS,
	CLEARANCE,
	createPlazaGrid,
	footprint,
	groundHeight,
	OBSTACLES,
	SEAT_FOOTPRINTS,
} from './walkable';

describe("the plaza's walkable ground", () => {
	const grid = createPlazaGrid();

	it('keeps avatars off the fountain, the table and the stage', () => {
		expect(grid.isFree(FOUNTAIN.x, FOUNTAIN.z)).toBe(false);
		for (const round of [-TABLE.sweep, -60, -20, 0, 20, 60, TABLE.sweep]) {
			const { x, z } = onTable({ round, out: 0 });
			expect(grid.isFree(x, z), `${round}°`).toBe(false);
		}
		for (const side of [-1, 1] as const)
			for (const along of [0.1, TABLE.arm / 2, TABLE.arm - 0.05]) {
				const { x, z } = onArm(side, along);
				expect(grid.isFree(x, z), `arm ${side}, ${along} m`).toBe(false);
			}
		expect(grid.isFree(STAGE.cx, STAGE.zf + 0.2)).toBe(false);
	});

	it('keeps avatars off every prop standing on the paving', () => {
		for (const prop of PROPS) {
			const inside =
				prop.at.x > BOUNDS.x0 &&
				prop.at.x < BOUNDS.x1 &&
				prop.at.z > BOUNDS.z0 &&
				prop.at.z < BOUNDS.z1;
			if (inside) expect(grid.isFree(prop.at.x, prop.at.z), prop.kind).toBe(false);
		}
		expect(OBSTACLES.length).toBeGreaterThan(PROPS.length);
	});

	it('leaves no walkable ground inside anything standing on the paving, nor on the table', () => {
		const blockers = TABLES.flatMap((table) => table.blockers);
		const inside: string[] = [];
		for (let x = BOUNDS.x0; x <= BOUNDS.x1; x += 0.05)
			for (let z = BOUNDS.z0; z <= BOUNDS.z1; z += 0.05) {
				if (!grid.isFree(x, z)) continue;
				const onObstacle = OBSTACLES.some((o) => distanceTo(o, x, z) === 0);
				const onTable = blockers.some(({ x: bx, z: bz, hx, hz, turn = 0 }) => {
					const lx = (x - bx) * Math.cos(turn) - (z - bz) * Math.sin(turn);
					const lz = (x - bx) * Math.sin(turn) + (z - bz) * Math.cos(turn);
					return Math.abs(lx) < hx && Math.abs(lz) < hz;
				});
				if (onObstacle || onTable) inside.push(`${x.toFixed(2)}, ${z.toFixed(2)}`);
			}
		expect(inside).toEqual([]);
	});

	it('leaves the open paving free: before the table, within it, behind it, round the fountain', () => {
		expect(grid.isFree(TABLE.centre.x, 3)).toBe(true);
		// Between its arms, within its curve.
		expect(grid.isFree(TABLE.centre.x, TABLE.centre.z)).toBe(true);
		expect(grid.isFree(TABLE.centre.x, TABLE.centre.z - 1.2)).toBe(true);
		expect(grid.isFree(TABLE.centre.x, 8)).toBe(true);
		expect(grid.isFree(TABLE.centre.x, -3.5)).toBe(true);
		expect(grid.isFree(FOUNTAIN.x, FOUNTAIN.z - 2.3)).toBe(true);
		expect(grid.isFree(FOUNTAIN.x, FOUNTAIN.z + 2.3)).toBe(true);
	});

	it('connects the whole plaza: from the front, the stage, the fountain and both corners', () => {
		const from = { x: TABLE.centre.x, z: 3 };
		for (const to of [
			{ x: STAGE.cx, z: STAGE.zf + 1 },
			{ x: FOUNTAIN.x + 2.3, z: FOUNTAIN.z },
			{ x: BOUNDS.x0 + 0.5, z: BOUNDS.z0 + 0.5 },
			{ x: BOUNDS.x1 - 2, z: BOUNDS.z0 + 2.5 },
		])
			expect(grid.findPath(from, grid.nearestFree(to.x, to.z)).length).toBeGreaterThan(0);
	});

	it('keeps the walk round the table open: from before it to behind it, round an arm', () => {
		// Before the middle of its open side, and behind the middle of its row of seats.
		const before = { x: TABLE.centre.x, z: 2.5 };
		const behind = grid.nearestFree(TABLE.centre.x, onTable({ round: 0, out: 2.2 }).z);
		const length = pathLength(grid, before, behind);
		// Round an arm's end, along it and a quarter of the way round its curve, a step out from its
		// edge, and on to behind it: half the way round it, and hardly more.
		const hug = TABLE.radius + TABLE.half + CLEARANCE + 0.3;
		const corner = { x: TABLE.centre.x + hug, z: TABLE.centre.z + TABLE.arm + CLEARANCE };
		const round =
			Math.hypot(corner.x - before.x, corner.z - before.z) +
			(corner.z - TABLE.centre.z) +
			(Math.PI / 2) * hug +
			Math.abs(behind.z - (TABLE.centre.z - hug));
		expect(length).toBeGreaterThan(0);
		expect(length).toBeLessThan(round);
	});

	it('keeps the walk across the plaza open, before the table and behind it', () => {
		for (const z of [3, -3.5]) {
			const from = grid.nearestFree(BOUNDS.x0 + 0.5, z);
			const to = grid.nearestFree(STAGE.x0 - 0.5, z);
			const straight = Math.hypot(to.x - from.x, to.z - from.z);
			expect(pathLength(grid, from, to), `z ${z}`).toBeLessThan(1.15 * straight);
		}
		// Past the fountain, before the stage.
		const from = grid.nearestFree(BOUNDS.x0 + 0.5, 0.3);
		const to = grid.nearestFree(BOUNDS.x1 - 0.5, 0.3);
		expect(pathLength(grid, from, to)).toBeLessThan(1.3 * (to.x - from.x));
	});

	it('lets a body through between the fountain and the bench beside it, and between the orange tree and the mast by the lawn', () => {
		const bench = nearestProp('bench', FOUNTAIN);
		const mast = nearestProp('mast', { x: BOUNDS.x0, z: BOUNDS.z1 });
		const tree = nearestProp('tree', mast.at);
		expect(tree.kind === 'tree' && tree.fruit).toBe(P.orange);
		for (const [a, b] of [
			[BASIN, footprint(bench)],
			[footprint(tree), footprint(mast)],
		] as const) {
			const [p, q] = nearest(solid(a), solid(b));
			expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(2 * CLEARANCE + SPARE);
			expect(walksThrough(grid, p, q)).toBe(true);
		}
	});

	it('lets a body through any gap it passes with room to spare, whichever way it runs and wherever it falls on the cells', () => {
		const box: Bounds = { x0: -3, x1: 3, z0: -3, z1: 3 };
		const gap = 2 * CLEARANCE + SPARE;
		const shut: string[] = [];
		for (let degrees = 0; degrees <= 90; degrees += 15) {
			const ux = Math.cos((degrees * Math.PI) / 180);
			const uz = Math.sin((degrees * Math.PI) / 180);
			for (let i = 0; i < 4; i++)
				for (let j = 0; j < 4; j++) {
					// A gap from a corner of a bench, or from a basin, to a post `degrees` round from it.
					const p = { x: (i * grid.cell) / 4, z: (j * grid.cell) / 4 };
					const q = { x: p.x + ux * gap, z: p.z + uz * gap };
					const post: Obstacle = { kind: 'circle', x: q.x + ux * 0.2, z: q.z + uz * 0.2, r: 0.2 };
					const bench: Obstacle = { kind: 'rect', x: p.x - 0.6, z: p.z - 0.2, hx: 0.6, hz: 0.2 };
					const basin: Obstacle = { kind: 'circle', x: p.x - ux * 1.7, z: p.z - uz * 1.7, r: 1.7 };
					for (const near of [bench, basin]) {
						const cells = createNavGrid(box, [near, post], CLEARANCE, grid.cell);
						if (!walksThrough(cells, p, q)) shut.push(`${near.kind}, ${degrees}°, ${i}, ${j}`);
					}
				}
		}
		expect(shut).toEqual([]);
	});
});

describe('the ground whoever strolls keeps to', () => {
	const grid = createPlazaGrid();
	const strolling = grid.strolling;
	const seats = TABLES.flatMap((table) => table.seats);
	/**
	 * The least a stroll keeps from a seat's footprint: the clearance, but for half a cell's
	 * diagonal, as far as a straight line crossing only free cells may pass from their middles.
	 */
	const KEEPS = CLEARANCE - (grid.cell * Math.SQRT2) / 2;
	/** How near (x, z) comes to any seat's footprint: 0 on one. */
	const toSeats = (x: number, z: number): number =>
		Math.min(...SEAT_FOOTPRINTS.map((seat) => distanceTo(seat, x, z)));

	it('has a footprint for every seat of every table: whoever sits there, round them', () => {
		expect(SEAT_FOOTPRINTS).toHaveLength(seats.length);
		for (const seat of seats) {
			expect(toSeats(seat.x, seat.z)).toBe(0);
			expect(toSeats(seat.x + BODY_RADIUS * 0.99, seat.z)).toBe(0);
		}
	});

	it('keeps whoever strolls off every seat, while a walk to sit still reaches each', () => {
		const before = { x: TABLES[0]?.at.x ?? 0, z: 3 };
		const behind = grid.nearestFree(TABLES[0]?.at.x ?? 0, -4.5);
		for (const [k, seat] of seats.entries()) {
			expect(strolling.isFree(seat.x, seat.z), `seat ${k}`).toBe(false);
			expect(grid.isFree(seat.x, seat.z), `seat ${k}`).toBe(true);
			for (const from of [before, behind]) expect(grid.findPath(from, seat).at(-1)).toEqual(seat);
			expect(strolling.findPath(behind, seat), `seat ${k}`).toEqual([]);
			// Round it, nothing a stroll stands on comes nearer it than it keeps.
			for (let dx = -1.2; dx <= 1.2; dx += 0.05)
				for (let dz = -1.2; dz <= 1.2; dz += 0.05) {
					const x = seat.x + dx;
					const z = seat.z + dz;
					if (strolling.isFree(x, z)) expect(toSeats(x, z)).toBeGreaterThanOrEqual(KEEPS);
				}
		}
	});

	it('connects the whole plaza still: from the front, the stage, the fountain, both corners and behind the seats', () => {
		const from = { x: TABLE.centre.x, z: 3 };
		for (const to of [
			{ x: STAGE.cx, z: STAGE.zf + 1 },
			{ x: FOUNTAIN.x + 2.3, z: FOUNTAIN.z },
			{ x: BOUNDS.x0 + 0.5, z: BOUNDS.z0 + 0.5 },
			{ x: BOUNDS.x1 - 2, z: BOUNDS.z0 + 2.5 },
			{ x: TABLE.centre.x, z: -4.5 },
		]) {
			const goal = strolling.nearestFree(to.x, to.z);
			expect(strolling.findPath(from, goal).at(-1)).toEqual(goal);
		}
	});

	it('strolls across the plaza never over a seat: every path keeps the clearance from them all', () => {
		const random = createRandom(853);
		const { x0, x1, z0, z1 } = BOUNDS;
		const spot = (): Point =>
			strolling.nearestFree(x0 + random() * (x1 - x0), z0 + random() * (z1 - z0));
		let closest = Infinity;
		let crossings = 0;
		for (let walk = 0; walk < 200; walk++) {
			const from = spot();
			const to = spot();
			const path = strolling.findPath(from, to);
			expect(path.at(-1)).toEqual(to);
			let at = from;
			for (const next of path) {
				const n = Math.ceil(Math.hypot(next.x - at.x, next.z - at.z) / 0.02);
				for (let k = 0; k <= n; k++) {
					const x = at.x + ((next.x - at.x) * k) / n;
					const z = at.z + ((next.z - at.z) * k) / n;
					closest = Math.min(closest, toSeats(x, z));
				}
				at = next;
			}
			// The same walk on the walking grid, for whoever walks there: straight over the seats at times.
			let on = from;
			for (const next of grid.findPath(from, to)) {
				const n = Math.ceil(Math.hypot(next.x - on.x, next.z - on.z) / 0.02);
				for (let k = 0; k <= n; k++) {
					const x = on.x + ((next.x - on.x) * k) / n;
					const z = on.z + ((next.z - on.z) * k) / n;
					if (toSeats(x, z) === 0) {
						crossings++;
						break;
					}
				}
				on = next;
			}
		}
		expect(closest).toBeGreaterThanOrEqual(KEEPS);
		expect(crossings).toBeGreaterThan(0);
	});
});

/**
 * How much more than a body and its clearance on either side a gap has, in metres, that a body
 * always passes: less than the gap between the fountain and the bench beside it has, as drawn.
 */
const SPARE = 0.3;

/**
 * Whether a walk on `grid` goes through the gap between `p` and `q`, the nearest points of two
 * things: from a step to one side of the gap's middle, square to it, to a step to the other,
 * crossing between them rather than going round either.
 */
function walksThrough(grid: NavGrid, p: Point, q: Point): boolean {
	const { from, to } = across(p, q);
	let at = from;
	for (const next of grid.findPath(from, to)) {
		if (crosses(at, next, p, q)) return true;
		at = next;
	}
	return false;
}

/** How far to each side of a gap's middle a walk through it starts and ends, in metres. */
const STEP = 0.5;

type Solid = Extract<Obstacle, { kind: 'circle' | 'rect' }>;

const isSolid = (o: Obstacle): o is Solid => o.kind === 'circle' || o.kind === 'rect';

function solid(o: Obstacle): Solid {
	if (!isSolid(o)) throw new Error(`Not round nor square: ${o.kind}`);
	return o;
}

/** The prop of `kind` nearest to `spot`. */
function nearestProp(kind: Prop['kind'], spot: Point): Prop {
	const [first] = PROPS.filter((p) => p.kind === kind).sort(
		(a, b) =>
			Math.hypot(a.at.x - spot.x, a.at.z - spot.z) - Math.hypot(b.at.x - spot.x, b.at.z - spot.z),
	);
	if (!first) throw new Error(`No ${kind} in the plaza`);
	return first;
}

/** The point of `o` nearest to `p`: `p` itself, within it. */
function onto(o: Solid, p: Point): Point {
	if (o.kind === 'rect') {
		return {
			x: Math.min(Math.max(p.x, o.x - o.hx), o.x + o.hx),
			z: Math.min(Math.max(p.z, o.z - o.hz), o.z + o.hz),
		};
	}
	const d = Math.hypot(p.x - o.x, p.z - o.z);
	return d <= o.r ? p : { x: o.x + ((p.x - o.x) * o.r) / d, z: o.z + ((p.z - o.z) * o.r) / d };
}

/** The nearest points of two things apart, one on each: each the nearest of its own to the other. */
function nearest(a: Solid, b: Solid): [Point, Point] {
	let p = onto(a, { x: b.x, z: b.z });
	let q = onto(b, p);
	for (let k = 0; k < 200; k++) {
		p = onto(a, q);
		q = onto(b, p);
	}
	return [p, q];
}

/** Where a walk through the gap between `p` and `q` starts and ends. */
function across(p: Point, q: Point): { from: Point; to: Point } {
	const length = Math.hypot(q.x - p.x, q.z - p.z);
	const middle = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
	const nx = -(q.z - p.z) / length;
	const nz = (q.x - p.x) / length;
	return {
		from: { x: middle.x - nx * STEP, z: middle.z - nz * STEP },
		to: { x: middle.x + nx * STEP, z: middle.z + nz * STEP },
	};
}

/** Whether the segment from `a` to `b` crosses the one from `c` to `d`. */
function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
	const side = (p: Point, q: Point, r: Point): number =>
		(q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
	return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

describe('groundHeight', () => {
	it('is the paving in the plaza and a lawn on the lawns, rounded corners and all', () => {
		expect(groundHeight(0, 0)).toBe(0);
		expect(groundHeight(-8, 9.5)).toBe(LAWN_HEIGHT);
		expect(groundHeight(11.3, 0)).toBe(LAWN_HEIGHT);
		// The lawn's corner at (-3.6, 9.1) is rounded off.
		expect(groundHeight(-3.65, 9.15)).toBe(0);
		expect(groundHeight(-4.3, 9.6)).toBe(LAWN_HEIGHT);
	});
});
