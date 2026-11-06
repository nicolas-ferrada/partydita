// One step of a steered avatar: as far as it goes the way it's pushed without entering a blocked
// cell, sliding along whatever stands in the way.
import type { NavGrid, Point } from '../nav/grid';

/**
 * The turns tried, in radians, nearest first and each side in turn. A step turned by an angle keeps
 * only its share along the new way, its cosine.
 */
const TURNS: readonly number[] = [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75].map(
	(degrees) => (degrees * Math.PI) / 180,
);

/** The directions around a point in which a step looks for what blocks it. */
const AROUND: readonly Point[] = Array.from({ length: 12 }, (_, i) => ({
	x: Math.cos((i * Math.PI) / 6),
	z: Math.sin((i * Math.PI) / 6),
}));

/**
 * The way out from whatever blocks the ground around `at`, or null when nothing does. It looks one
 * and two cells away: the cells turn a round obstacle into flat steps, and only the further ring
 * sees it curve.
 */
function awayFromBlocked(grid: NavGrid, at: Point): Point | null {
	let x = 0;
	let z = 0;
	for (const ring of [1, 2]) {
		const r = ring * grid.cell;
		for (const d of AROUND) {
			if (grid.isFree(at.x + d.x * r, at.z + d.z * r)) continue;
			x -= d.x / ring;
			z -= d.z / ring;
		}
	}
	const length = Math.hypot(x, z);
	return length > 1e-9 ? { x: x / length, z: z / length } : null;
}

/** The first of the step's turns that `allowed` lets through, or `from` when none does. */
function firstAllowed(from: Point, dx: number, dz: number, allowed: (to: Point) => boolean): Point {
	for (const turn of TURNS) {
		const c = Math.cos(turn);
		const s = Math.sin(turn);
		const to = { x: from.x + (dx * c - dz * s) * c, z: from.z + (dx * s + dz * c) * c };
		if (allowed(to)) return to;
	}
	return from;
}

/**
 * Where a step of (dx, dz) from `from` ends, keeping to free cells. Straight ahead when the way is
 * free. Else it takes the push along the face of what's in the way, turned no more than it must:
 * so it slides along a wall and round a pillar, and goes nowhere pushed head-on into a wall. From
 * inside a blocked cell, as from a seat at a table, only a step nearer the free ground goes.
 */
export function slide(grid: NavGrid, from: Point, dx: number, dz: number): Point {
	if (dx === 0 && dz === 0) return from;
	if (!grid.isFree(from.x, from.z)) {
		const exit = grid.nearestFree(from.x, from.z);
		const away = Math.hypot(from.x - exit.x, from.z - exit.z);
		return firstAllowed(from, dx, dz, (to) => Math.hypot(to.x - exit.x, to.z - exit.z) < away);
	}
	const ahead = { x: from.x + dx, z: from.z + dz };
	if (grid.lineFree(from, ahead)) return ahead;
	const out = awayFromBlocked(grid, from);
	const into = out ? dx * out.x + dz * out.z : 0;
	const along = out && into < 0 ? { x: dx - into * out.x, z: dz - into * out.z } : { x: dx, z: dz };
	return firstAllowed(from, along.x, along.z, (to) => grid.lineFree(from, to));
}
