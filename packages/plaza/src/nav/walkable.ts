// The plaza's walkable ground: the paving between the houses, the stage and the lawns, what takes
// room on it, and how high it stands, all from the plaza's layout.
import { BODY_RADIUS } from '../avatars/body';
import { FOUNTAIN, LAWN_CORNER, LAWN_HEIGHT, LAWNS, PROPS, STAGE, type Prop } from '../layout';
import { TABLES } from '../tables';
import { createNavGrid, type Bounds, type NavGrid, type Obstacle } from './grid';

/** Where avatars may stand: the paving, short of the houses' doorsteps and the lawns' far side. */
export const BOUNDS: Bounds = { x0: -10.1, x1: 11.6, z0: -5.7, z1: 9.7 };

/**
 * How far an avatar's middle keeps from anything in its way: about its body's radius, so it
 * brushes past but never into a prop.
 */
export const CLEARANCE = 0.38;

/**
 * Fine enough that a gap the body passes with a cell's diagonal to spare, 0.28 m, has free cells
 * all the way across, such as between the fountain and the bench beside it, and coarse enough for a
 * quick search across the plaza.
 */
const CELL = 0.2;

const circle = (x: number, z: number, r: number): Obstacle => ({ kind: 'circle', x, z, r });

// Each footprint below is the least, to the centimetre, that keeps out of what is drawn there both
// a body keeping the clearance from it, from its feet to the top of its head, and the ball rolling
// against it.

/** The ground the fountain's basin takes up: its rim's lip, which juts out at a body's widest. */
export const BASIN: Obstacle = circle(FOUNTAIN.x, FOUNTAIN.z, 1.71);

/** The ground a prop takes up. */
export function footprint(prop: Prop): Obstacle {
	const { x, z } = prop.at;
	switch (prop.kind) {
		case 'bench':
			// Its seat and legs, and its back, which leans out behind.
			return { kind: 'rect', x, z: z - 0.04, hx: 0.63, hz: 0.19 };
		case 'lampPost':
		case 'mast':
			// The foot it stands on.
			return circle(x, z, 0.17);
		case 'pot':
			// A bush's leaves, which spill over its rim.
			return circle(x, z, 0.33);
		case 'tree':
			// Not just its trunk: its lowest leaves hang down to a character's head. This keeps a head
			// out of them on the smallest tree the plaza grows; a bigger one's hang higher.
			return circle(x, z, 0.6);
		case 'palm':
			// Its trunk, which leans out as it rises.
			return circle(x, z, 0.2);
	}
}

/** What stands on the paving: the fountain, the table, the stage, props. */
export const OBSTACLES: readonly Obstacle[] = [
	BASIN,
	...TABLES.map((table) => table.footprint),
	// The stage, and its steps in front: the clearance takes in the rest of them.
	{
		kind: 'rect',
		x: (STAGE.x0 + STAGE.x1) / 2,
		z: (STAGE.zb + STAGE.zf + 0.3) / 2,
		hx: (STAGE.x1 - STAGE.x0) / 2 + 0.1,
		hz: (STAGE.zf + 0.3 - STAGE.zb) / 2,
	},
	...PROPS.map(footprint),
];

/** Where the tables' seats are: walkable, however near their tables they stand. */
const SEATS = TABLES.flatMap((table) => table.seats);

/**
 * The ground each of the tables' seats takes up: the body of whoever sits there, wider than the pouf
 * under it. Whoever strolls on their own keeps the clearance from it, as from what stands on the
 * paving, so that they never walk over a seat nor through whoever sits in it.
 */
export const SEAT_FOOTPRINTS: readonly Obstacle[] = SEATS.map(({ x, z }) =>
	circle(x, z, BODY_RADIUS),
);

/**
 * The plaza's walkable grid, and its `strolling` ground, off the seats too. Each plaza builds its
 * own, as it holds the search's working memory.
 */
export const createPlazaGrid = (): NavGrid =>
	createNavGrid(BOUNDS, OBSTACLES, CLEARANCE, CELL, SEATS, SEAT_FOOTPRINTS);

/** Whether (x, z) is on a lawn, whose corners are rounded. */
function onLawn(x: number, z: number): boolean {
	return LAWNS.some(([x0, z0, x1, z1]) => {
		if (x < x0 || x > x1 || z < z0 || z > z1) return false;
		// Within a corner's square, only inside its rounded part.
		const cx = Math.min(Math.max(x, x0 + LAWN_CORNER), x1 - LAWN_CORNER);
		const cz = Math.min(Math.max(z, z0 + LAWN_CORNER), z1 - LAWN_CORNER);
		return Math.hypot(x - cx, z - cz) <= LAWN_CORNER;
	});
}

/** How high the ground stands at (x, z): the paving, or a lawn a little above it. */
export const groundHeight = (x: number, z: number): number => (onLawn(x, z) ? LAWN_HEIGHT : 0);
