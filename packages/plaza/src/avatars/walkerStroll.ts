// Where a walker is, which every screen works out alone, as it does each of a room's bots: on the
// stroll they take (stroll.ts), from a seed the walker's place in the cast gives and a clock every
// screen in the room shares, at the walkers' own pace. So every screen draws each walker in the same
// place, and one that comes later places them where the others do. Each walk's path is worked out
// once, as it sets off, and only read on every frame.
import { along, routeOf, type Along, type Route } from '../nav/along';
import type { NavGrid } from '../nav/grid';
import { strollAt, type StrollStep } from '../stroll';
import { PLAYER_GAIT, WALKER_GAIT } from './gait';

/**
 * How many times slower than the stroll's own clock a walker's runs: the stroll is timed for the
 * members' pace, and a walker plays it at its own, slower one, every wait and rest as much longer,
 * so that each of its walks still ends before the next sets off.
 */
export const SLOWER = PLAYER_GAIT.speed / WALKER_GAIT.speed;

/**
 * The seed of the stroll of the walker at `place` in the cast, the same on every screen: never a
 * member's id, which is a player's UUID or a bot's, as `@bot:1`, neither with a space.
 */
export const walkerSeed = (place: number): string => `walker ${place}`;

export interface WalkerStroll {
	/**
	 * Where the walker is at `time`, in milliseconds on a clock every screen shares, and which way it
	 * walks there, or none while it stands.
	 */
	where(time: number): Along;
}

/**
 * The stroll of the walker of `seed` along the paths of `grid`, the ground walkers keep to: each walk
 * from the free ground nearest where the stroll's walk sets off, where the one before it ended, to
 * the free ground nearest where it goes.
 */
export function createWalkerStroll(seed: string, grid: NavGrid): WalkerStroll {
	// The stroll's walk on now, on its own clock, and its path.
	let step: StrollStep | undefined;
	let route: Route | undefined;
	return {
		where(time) {
			const own = time / SLOWER;
			if (!step || !route || own < step.began || own >= step.next) {
				step = strollAt(seed, own);
				const { at, to } = step.walk;
				route = routeOf(grid, grid.nearestFree(at.x, at.z), grid.nearestFree(to.x, to.z));
			}
			// As far as it has walked at its pace since its walk set off, on the shared clock.
			return along(route, ((time - step.began * SLOWER) / 1000) * WALKER_GAIT.speed);
		},
	};
}
