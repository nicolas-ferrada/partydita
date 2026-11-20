// The way a launched character runs back from the fountain to where it was: the plaza's own path
// around what stands on the paving, from the walkable grid, which every screen builds alike, so that
// every screen runs them the same way; and where along it they are, and which way they face.
import type { NavGrid, Point } from '../nav/grid';

/**
 * The way from `from`, where one off the paving stands, as on the fountain's rim, to `to`, as a seat:
 * first out to the nearest free ground, then the grid's path, then in to `to` where it stands closer
 * to what's beside it than walking keeps, as a seat by its table does. Empty when no path gets there.
 */
export function routeBack(
	grid: Pick<NavGrid, 'isFree' | 'nearestFree' | 'findPath'>,
	from: Point,
	to: Point,
): readonly Point[] {
	const start = grid.isFree(from.x, from.z) ? from : grid.nearestFree(from.x, from.z);
	const goal = grid.isFree(to.x, to.z) ? to : grid.nearestFree(to.x, to.z);
	const path = grid.findPath(start, goal);
	if (path.length === 0) return [];
	const route: Point[] = [{ x: from.x, z: from.z }];
	if (start !== from) route.push(start);
	for (const p of path) route.push({ x: p.x, z: p.z });
	if (goal !== to) route.push({ x: to.x, z: to.z });
	return route;
}

/** How long `route` is, in metres. */
export function routeLength(route: readonly Point[]): number {
	let length = 0;
	for (let i = 1; i < route.length; i++) {
		const a = route[i - 1];
		const b = route[i];
		if (a && b) length += Math.hypot(b.x - a.x, b.z - a.z);
	}
	return length;
}

/**
 * Where `d` metres along `route` is, written into `out`, its last point taken as `end` when given:
 * where the one it brings back is by then, if not where it was. Before its start, its start, and
 * past its end, its end.
 */
export function alongRoute(
	route: readonly Point[],
	d: number,
	out: { x: number; z: number },
	end?: Point,
): void {
	let left = Math.max(0, d);
	const last = route.length - 1;
	for (let i = 1; i <= last; i++) {
		const a = route[i - 1];
		const b = i === last && end ? end : route[i];
		if (!a || !b) break;
		const step = Math.hypot(b.x - a.x, b.z - a.z);
		if (left <= step || i === last) {
			const k = step > 0 ? Math.min(1, left / step) : 1;
			out.x = a.x + (b.x - a.x) * k;
			out.z = a.z + (b.z - a.z) * k;
			return;
		}
		left -= step;
	}
	const only = (last <= 0 ? end : undefined) ?? route[0];
	out.x = only?.x ?? 0;
	out.z = only?.z ?? 0;
}

/** How far before and after a point along a route its heading looks, in metres: corners ease. */
const LOOK = 0.35;

const before = { x: 0, z: 0 };
const after = { x: 0, z: 0 };

/**
 * Which way one `d` metres along `route` heads, as a pose faces (0 toward +z): along the way from a
 * little before there to a little after, so that it turns round a corner rather than at it.
 */
export function headingAlong(route: readonly Point[], d: number, end?: Point): number {
	alongRoute(route, d - LOOK, before, end);
	alongRoute(route, d + LOOK, after, end);
	return Math.atan2(after.x - before.x, after.z - before.z);
}
