// Where someone has got some way into a walk across the grid, and how long the walk is: along the
// path an avatar takes there, so that a walk that began a while ago places them where walking it
// would have them by now.
import type { NavGrid, Point } from './grid';

/** The points of a walk across the grid, from where it sets off to where it ends. */
export type Route = readonly [Point, ...Point[]];

/** Where someone is along a route, and which way they go there. */
export interface Along {
	readonly at: Point;
	/** The way they go there, of any length, or null at the route's end. */
	readonly way: Point | null;
}

/**
 * The points someone walking from `from` to `to` on `grid` goes through after `from`, as the crowd
 * walks it: out to free ground first, and into a seat within a table's footprint last. None when
 * no path gets there.
 */
function waypoints(grid: NavGrid, from: Point, to: Point): Point[] {
	const start = grid.isFree(from.x, from.z) ? from : grid.nearestFree(from.x, from.z);
	const goal = grid.nearestFree(to.x, to.z);
	const path = grid.findPath(start, goal);
	if (path.length === 0) return [];
	const points = [start, ...path];
	if (goal.x !== to.x || goal.z !== to.z) points.push(to);
	return points;
}

/**
 * The route someone walking from `from` to `to` on `grid` takes, as the crowd walks it, worked out
 * once so that it can be read on every frame: only `from` when no path gets there.
 */
export function routeOf(grid: NavGrid, from: Point, to: Point): Route {
	return [from, ...waypoints(grid, from, to)];
}

/**
 * Where someone is once they've gone `metres` along `route`, and which way they go there: at its
 * end, going no way, once they've gone the whole way.
 */
export function along(route: Route, metres: number): Along {
	let here = route[0];
	let left = Math.max(0, metres);
	for (const next of route) {
		const length = Math.hypot(next.x - here.x, next.z - here.z);
		if (length > left) {
			const k = left / length;
			return {
				at: { x: here.x + (next.x - here.x) * k, z: here.z + (next.z - here.z) * k },
				way: { x: next.x - here.x, z: next.z - here.z },
			};
		}
		left -= length;
		here = next;
	}
	return { at: here, way: null };
}

/**
 * Where someone walking from `from` to `to` on `grid` is once they've gone `metres`, along the path
 * the crowd walks, and at `to` once they've gone the whole way. With no path there, they're still
 * at `from`.
 */
export function pointAlong(grid: NavGrid, from: Point, to: Point, metres: number): Point {
	return along(routeOf(grid, from, to), metres).at;
}

/** How long the path the crowd walks from `from` to `to` on `grid` is, in metres: 0 with none. */
export function pathLength(grid: NavGrid, from: Point, to: Point): number {
	const route = routeOf(grid, from, to);
	let here = route[0];
	let length = 0;
	for (const next of route) {
		length += Math.hypot(next.x - here.x, next.z - here.z);
		here = next;
	}
	return length;
}
