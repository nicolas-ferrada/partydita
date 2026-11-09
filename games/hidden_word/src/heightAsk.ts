// When the game asks for the screen's height (`claimHeight`), which on a phone shrinks the strip to
// its band: on the player's own turn, with its keys, and on every turn where the game's place,
// without the band, is short, where even someone else's turn wouldn't fit under the strip. The
// band makes the place taller, so a place measured with it can't say it's short without it: what
// it tells is only ever that it's short, and in doubt, the ask holds, so that asking, which makes
// the place taller, never stops the ask that made it so.
import { SHORT_UNDER } from './layout';

export interface HeightAsk {
	/** The game asks for the height now. */
	readonly asking: boolean;
	/** The place without the band is short, or undefined while no measure has said. */
	readonly short: boolean | undefined;
}

/** Before anything is known or asked. */
export const NOT_ASKING: HeightAsk = { asking: false, short: undefined };

/**
 * The ask after `before`, in the turns or not, on the player's own turn or not, with the place
 * measured `height` tall while `before` was asked, or undefined before it's laid out.
 */
export function nextAsk(
	before: HeightAsk,
	now: { readonly turn: boolean; readonly mine: boolean; readonly height: number | undefined },
): HeightAsk {
	let { short } = before;
	// A place not laid out, as one hidden, says nothing.
	if (now.height !== undefined && now.height > 0) {
		if (!before.asking) short = now.height < SHORT_UNDER;
		// With the band, a place still short was shorter without it.
		else if (now.height < SHORT_UNDER) short = true;
	}
	const held = before.asking && short === undefined;
	return { asking: now.turn && (now.mine || short === true || held), short };
}
