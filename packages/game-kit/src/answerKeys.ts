// A question's options on a physical keyboard, as the production client takes them, in Trivia and
// in the Daily Trivia: 1 to 4, the numpad's too, and A to D pick the option at that place on
// screen, whichever option lands there. Listened for on the page, through the page keys, which
// leave alone a shortcut, a word being composed, a field and a layer over the question, and never
// take the focus. No arrows: four options in a column leave left and right nothing to do, and the
// d-pad already moves between them.
import type { Attachment } from 'svelte/attachments';
import { pageKeys } from './pageKeys';
import { TILE_LETTERS } from './tile';

/** What the screen reads of a key going down. */
export interface KeyPress {
	/** What it types, as the keyboard's layout says. */
	readonly key: string;
	/** Where it is on the keyboard, whatever the layout. */
	readonly code: string;
}

/** The number on the digits' row a key is on, as "Digit3" says 3, or null. */
function digitRow(code: string): number | null {
	const digit = /^Digit([1-9])$/.exec(code)?.[1];
	return digit === undefined ? null : Number(digit);
}

/**
 * The place on screen, from 0, that `press` picks among `count` options, or null: by the number it
 * types, or the digits' row's number where the layout types something else there, as AZERTY's
 * does without Shift, or by the letter it types, in either case.
 */
export function placeOfKey(press: KeyPress, count: number): number | null {
	const typed = /^[1-9]$/.test(press.key) ? Number(press.key) : digitRow(press.code);
	const place =
		typed === null
			? (TILE_LETTERS as readonly string[]).indexOf(press.key.toUpperCase())
			: typed - 1;
	return place >= 0 && place < Math.min(count, TILE_LETTERS.length) ? place : null;
}

/**
 * An attachment for the question's element: while it's attached, a key that picks one of its
 * `count` places goes to `answer`, which says whether it took the answer, and the key is taken
 * only then, as while the question is read or once the player picked, it isn't.
 */
export function answerKeys(
	count: () => number,
	answer: (place: number) => boolean,
): Attachment<HTMLElement> {
	return pageKeys((event) => {
		const place = placeOfKey(event, count());
		return place !== null && answer(place);
	});
}
