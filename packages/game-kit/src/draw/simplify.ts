// A finished stroke's points thinned out (Ramer–Douglas–Peucker): the ones that stray less than the
// tolerance from the line between their neighbors go, so that the stroke looks the same with a
// fraction of them. A finger sends a point on every frame and more, most of them on a straight run.
import { coordOf as c } from './drawing';

/** How far a point may stray from the line and still go, in units: about a pixel on a phone. */
export const SIMPLIFY_TOLERANCE = 1;

/** The square of the distance from point `i` to the line through points `a` and `b`. */
function strayOf(points: readonly number[], i: number, a: number, b: number): number {
	const ax = c(points, a * 2);
	const ay = c(points, a * 2 + 1);
	const dx = c(points, b * 2) - ax;
	const dy = c(points, b * 2 + 1) - ay;
	const px = c(points, i * 2) - ax;
	const py = c(points, i * 2 + 1) - ay;
	const length = dx * dx + dy * dy;
	if (length === 0) return px * px + py * py;
	const cross = px * dy - py * dx;
	return (cross * cross) / length;
}

/** `points`, x then y, without the ones the stroke can do without, first and last always kept. */
export function simplify(
	points: readonly number[],
	tolerance: number = SIMPLIFY_TOLERANCE,
): number[] {
	// The same point twice in a row says nothing more.
	const unique: number[] = [];
	for (let i = 0; i < points.length; i += 2) {
		const n = unique.length;
		if (n === 0 || unique[n - 2] !== points[i] || unique[n - 1] !== points[i + 1]) {
			unique.push(c(points, i), c(points, i + 1));
		}
	}
	const count = unique.length / 2;
	if (count <= 2) return unique;
	const keep = new Uint8Array(count);
	keep[0] = 1;
	keep[count - 1] = 1;
	const limit = tolerance * tolerance;
	// A stack rather than recursion: a long stroke's runs would go deep.
	const runs: [number, number][] = [[0, count - 1]];
	for (let run = runs.pop(); run; run = runs.pop()) {
		const [a, b] = run;
		let farthest = -1;
		let most = limit;
		for (let i = a + 1; i < b; i++) {
			const stray = strayOf(unique, i, a, b);
			if (stray > most) {
				most = stray;
				farthest = i;
			}
		}
		if (farthest !== -1) {
			keep[farthest] = 1;
			runs.push([a, farthest], [farthest, b]);
		}
	}
	const kept: number[] = [];
	for (let i = 0; i < count; i++) if (keep[i]) kept.push(c(unique, i * 2), c(unique, i * 2 + 1));
	return kept;
}
