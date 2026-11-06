// The plaza's walkable ground: the paving between the houses, the stage and the lawns, what takes
// room on it, and how high it stands, all from the plaza's layout.
import {
	FOUNTAIN,
	IMPOSTOR,
	IMPOSTOR_POST,
	LAWN_CORNER,
	LAWN_HEIGHT,
	LAWNS,
	PROPS,
	STAGE,
	TRIVIA,
	TRIVIA_SIGN,
	TUTTI,
	TUTTI_HOURGLASS,
	TUTTI_TILE,
	TWENTY_ONE,
	type Prop,
} from '../layout';
import { createNavGrid, type Bounds, type NavGrid, type Obstacle } from './grid';

/** Where avatars may stand: the paving, short of the houses' doorsteps and the lawns' far side. */
export const BOUNDS: Bounds = { x0: -10.1, x1: 11.6, z0: -5.7, z1: 7.7 };

/**
 * How far an avatar's middle keeps from anything in its way: about its body's radius, so it
 * brushes past but never into a prop.
 */
export const CLEARANCE = 0.38;

/** Fine enough to pass between the tables, and coarse enough for a quick search across the plaza. */
const CELL = 0.35;

const circle = (x: number, z: number, r: number): Obstacle => ({ kind: 'circle', x, z, r });

/** The ground a prop takes up. */
function footprint(prop: Prop): Obstacle {
	const { x, z } = prop.at;
	switch (prop.kind) {
		case 'bench':
			return { kind: 'rect', x, z, hx: 0.65, hz: 0.3 };
		case 'lampPost':
		case 'mast':
			return circle(x, z, 0.2);
		case 'pot':
			return circle(x, z, 0.3);
		case 'tree':
			return circle(x, z, 0.52 * prop.size);
		case 'palm':
			return circle(x, z, 0.3);
	}
}

const post = (IMPOSTOR_POST.deg * Math.PI) / 180;

/** What stands on the paving: the fountain, the tables and what goes with them, the stage, props. */
export const OBSTACLES: readonly Obstacle[] = [
	// The fountain's basin.
	circle(FOUNTAIN.x, FOUNTAIN.z, 1.75),
	circle(IMPOSTOR.x, IMPOSTOR.z, 1.0),
	circle(
		IMPOSTOR.x + Math.cos(post) * IMPOSTOR_POST.r,
		IMPOSTOR.z + Math.sin(post) * IMPOSTOR_POST.r,
		0.15,
	),
	{ kind: 'rect', x: TUTTI.x, z: TUTTI.z, hx: 1.5, hz: 0.95 },
	circle(TUTTI_HOURGLASS.x, TUTTI_HOURGLASS.z, 0.45),
	circle(TUTTI_TILE.x, TUTTI_TILE.z, 0.35),
	{ kind: 'rect', x: TRIVIA.x, z: TRIVIA.z, hx: 0.65, hz: 0.4 },
	circle(TRIVIA_SIGN.x, TRIVIA_SIGN.z, 0.2),
	{ kind: 'rect', x: TWENTY_ONE.x, z: TWENTY_ONE.z, hx: 1.35, hz: 0.85 },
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

/** The plaza's walkable grid. Each plaza builds its own, as it holds the search's working memory. */
export const createPlazaGrid = (): NavGrid => createNavGrid(BOUNDS, OBSTACLES, CLEARANCE, CELL);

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
