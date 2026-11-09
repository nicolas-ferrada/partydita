// Where someone has got some way into a walk across the grid: along the path an avatar takes there,
// so that a walk that began a while ago places them where walking it would have them by now.
import type { NavGrid, Point } from './grid';

/**
 * Where someone walking from `from` to `to` on `grid` is once they've gone `metres`: along the path
 * the crowd walks, out to free ground first and into a seat within a table's footprint last, and
 * at `to` once they've gone the whole way. With no path there, they're still at `from`.
 */
export function pointAlong(grid: NavGrid, from: Point, to: Point, metres: number): Point {
	const start = grid.isFree(from.x, from.z) ? from : grid.nearestFree(from.x, from.z);
	const goal = grid.nearestFree(to.x, to.z);
	const path = grid.findPath(start, goal);
	if (path.length === 0) return from;
	const points = [start, ...path];
	if (goal.x !== to.x || goal.z !== to.z) points.push(to);
	let here = from;
	let left = Math.max(0, metres);
	for (const next of points) {
		const length = Math.hypot(next.x - here.x, next.z - here.z);
		if (length > left) {
			const k = left / length;
			return { x: here.x + (next.x - here.x) * k, z: here.z + (next.z - here.z) * k };
		}
		left -= length;
		here = next;
	}
	return here;
}
