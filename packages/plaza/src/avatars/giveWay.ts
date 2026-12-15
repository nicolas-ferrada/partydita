// Which walkers stroll the plaza among the room's people, its bots left out by whoever counts them:
// one gives way to each person, so that walkers and people together stay as many as the walkers
// asked for and the player, and none wears the look of anyone there, the next walker taking its
// place.
import { sameWear, type Design } from './design';

/**
 * How many walkers' designs a plaza that asks for `walkers` keeps: one more. Each member besides
 * the player takes a walker's place, so a look a member wears leaves one fewer to skip, but the
 * player's own would leave the plaza one short.
 */
export const walkerPool = (walkers: number): number => (walkers > 0 ? walkers + 1 : 0);

/**
 * Whether each of `designs`, the walkers' in their order, strolls the plaza that asks for `walkers`,
 * with `members` there besides the player, and `worn` what the player and the members wear: the
 * first that nobody there wears, one fewer than `walkers` for each member.
 */
export function strolling(
	designs: readonly Design[],
	walkers: number,
	members: number,
	worn: readonly Design[],
): boolean[] {
	let left = Math.max(0, walkers - members);
	return designs.map((design) => {
		if (left === 0 || worn.some((look) => sameWear(look, design))) return false;
		left -= 1;
		return true;
	});
}
