// The podium every game's end stands, and its image shares: the best three of the server's totals in
// order, among those who scored, so that no podium of zeros shows, and fewer with fewer who did,
// whether the game played to its end or ended early. A tie shares its place, and so its step's
// height. It only picks from the standings: the server counts every point.
import type { Standing } from './standings';

/** How many stand on the podium. */
export const PODIUM_PLACES = 3;

/** The podium's steps, best first: the first three of `standings` who scored. */
export function podiumOf<T extends Pick<Standing, 'total'>>(standings: readonly T[]): readonly T[] {
	return standings.filter(({ total }) => total > 0).slice(0, PODIUM_PLACES);
}

/** The step a place stands on, from 0, the highest: the first's, the second's, then the rest's. */
export function stepOf(place: number): number {
	return Math.min(Math.max(place, 1), PODIUM_PLACES) - 1;
}
