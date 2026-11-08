// The ids a room connection gives its actions and its pings, which their answers carry back.
import { ACTION_ID_MIN_LENGTH } from '@partydita/protocol';

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

/**
 * Makes ids: a random part as long as the contract's shortest, so that no two of the player's
 * connections share one, then a count, so that no two of this one do, however poor `random` is.
 * They say nothing about the room or the player. `random` is in [0, 1), as `Math.random`.
 */
export function cidMaker(random: () => number): () => string {
	let count = 0;
	return () => {
		let id = '';
		for (let digit = 0; digit < ACTION_ID_MIN_LENGTH; digit += 1) {
			id += DIGITS.charAt(Math.floor(random() * DIGITS.length));
		}
		const made = id + count.toString(36);
		count += 1;
		return made;
	};
}
