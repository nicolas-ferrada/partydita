// The benches of the tables' back rows as numbers: a plank under each seat of a row, across the way
// it faces and as wide as the room to its nearest neighbour on the row, so that a row's planks join
// into one bench that follows it, straight or curved; and the ground each plank takes up, which
// nobody walks into. The props draw them from here, and the walkable ground keeps off them.
import type { Seat } from './avatars/crowd';
import type { Obstacle } from './nav/grid';

/**
 * A plank's depth, across the way its seat faces, the room it leaves its neighbour, and the widest
 * it gets, in metres.
 */
export const PLANK = { depth: 0.42, gap: 0.02, widest: 1.0 } as const;

/** A plank of a back row's bench, under one of its seats. */
export interface Plank {
	/** Its middle, under the seat. */
	readonly x: number;
	readonly z: number;
	/** The way its seat faces, in radians, as a seat's (0 faces +z): the plank lies across it. */
	readonly facing: number;
	/** How high its top is: the seat's height. */
	readonly height: number;
	/** How wide it is, along the bench. */
	readonly width: number;
}

/** The plank under each seat of `row`. */
export function planksOf(row: readonly Seat[]): Plank[] {
	return row.map((seat) => {
		const nearest = Math.min(
			PLANK.widest + PLANK.gap,
			...row
				.filter((other) => other !== seat)
				.map((other) => Math.hypot(other.x - seat.x, other.z - seat.z)),
		);
		return {
			x: seat.x,
			z: seat.z,
			facing: seat.facing,
			height: seat.height,
			width: nearest - PLANK.gap,
		};
	});
}

/** Along `plank`, on the ground: a quarter turn from the way its seat faces. */
const alongOf = ({ facing }: Plank) => ({ x: Math.cos(facing), z: -Math.sin(facing) });

/**
 * The ground `plank` takes up, as circles along it that take it in whole: the walkable ground knows
 * no turned rectangles, and a plank lies across whichever way its seat faces.
 */
export function plankGround(plank: Plank): Obstacle[] {
	const count = Math.ceil(plank.width / PLANK.depth);
	const piece = plank.width / count;
	const r = Math.hypot(piece / 2, PLANK.depth / 2);
	const along = alongOf(plank);
	return Array.from({ length: count }, (_, i) => {
		const d = (i + 0.5) * piece - plank.width / 2;
		return { kind: 'circle', x: plank.x + along.x * d, z: plank.z + along.z * d, r };
	});
}

/** Whether (x, z) is on `plank`, seen from above. */
export function onPlank(plank: Plank, x: number, z: number): boolean {
	const along = alongOf(plank);
	const dx = x - plank.x;
	const dz = z - plank.z;
	const a = dx * along.x + dz * along.z;
	const across = dx * along.z - dz * along.x;
	return Math.abs(a) < plank.width / 2 && Math.abs(across) < PLANK.depth / 2;
}
