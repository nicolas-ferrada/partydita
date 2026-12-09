// Whether this device plays the block on screen, and if not, why: the player watches, as one who's
// out, has no seat or is in the audience; or this app can't play it, as the room plays another
// version of the rules than its copy of the simulation, or a microgame it doesn't have. A device that
// can't play sends nothing, and the room fails what it misses: it never guesses.
import type { CambioView } from '@partydita/protocol';
import { isMicrogame } from './block';
import { SIM_VERSION } from './sim';

export type Plays =
	/** The player plays it. */
	| 'play'
	/** The player watches it: out, with no seat, or in the audience. */
	| 'watch'
	/** The room plays another version of the rules than this app's simulation. */
	| 'outdated'
	/** The block names a microgame this app doesn't have. */
	| 'unsupported';

/** How this device takes the view's block, for the player `you`, who watches or not. */
export function playsOf(
	view: Pick<CambioView, 'sim' | 'list' | 'in'>,
	you: string,
	watching: boolean,
): Plays {
	if (view.sim !== SIM_VERSION) return 'outdated';
	if (!view.list.every(isMicrogame)) return 'unsupported';
	return !watching && view.in.includes(you) ? 'play' : 'watch';
}
