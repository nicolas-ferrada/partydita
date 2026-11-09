// Where the points chip floats what the player gains: up from its end, as the production client's,
// or beside it, within its row, under whatever keeps the room over the chip for itself, as a game's
// header does for its title. That holder says so as it starts, to every chip drawn under it.
import { getContext, setContext } from 'svelte';

const BESIDE = Symbol('gains float beside the chip');

/** Has every points chip drawn under the calling component float its gains beside it. */
export function floatGainsBeside(): void {
	setContext(BESIDE, true);
}

/** Whether a points chip floats its gains beside it, as a component over it asked. */
export function gainsFloatBeside(): boolean {
	return getContext<boolean | undefined>(BESIDE) === true;
}
