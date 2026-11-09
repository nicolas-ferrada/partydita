// While everyone writes their but, as the production client reads it: whether the player writes
// this round, their but as it shows and whether it's in, whether Send has anything new to write,
// and the scale the first-time tip explains a number with.
import { RATE_GUESS } from '@partydita/protocol';
import type { Screen } from './screen';
import type { en } from './texts/en';

/**
 * Whether the player writes a but this round: not one who watches, nor one seated with no number,
 * as one seated after the deal. Null for the moment before their own view of the round comes, so
 * that it never reads as watching on the way.
 */
export function writesOf(screen: Pick<Screen, 'watching' | 'number' | 'writing'>): boolean | null {
	if (screen.watching) return false;
	if (screen.writing === null) return null;
	return screen.number !== null;
}

/**
 * The player's but as it shows under Send: as the room keeps it, which the server cleaned, or, until
 * their own view brings it, as the room took it from this screen. Null while they have none.
 */
export function yoursOf(held: string | null, taken: string | null): string | null {
	return held ?? taken;
}

/** The player's but is in: the room counts them among who wrote, and there's a but to show. */
export function doneOf(ready: readonly string[], you: string, yours: string | null): boolean {
	return yours !== null && ready.includes(you);
}

/**
 * Whether Send has something to write: words in the field, other than the but that's in, as this
 * screen wrote it or as the room keeps it.
 */
export function hasNews({
	text,
	done,
	held,
	taken,
}: {
	readonly text: string;
	readonly done: boolean;
	readonly held: string | null;
	readonly taken: string | null;
}): boolean {
	const words = text.trim();
	return words !== '' && !(done && (words === held || words === taken));
}

/**
 * The tip's scale, as the production client's: what a guess's lowest number, its middle and its
 * highest mean, more or less.
 */
export const SCALE: readonly {
	readonly value: number;
	readonly label: Extract<keyof typeof en, 'tip.lowest' | 'tip.middle' | 'tip.highest'>;
}[] = [
	{ value: RATE_GUESS.min, label: 'tip.lowest' },
	{ value: Math.floor((RATE_GUESS.min + RATE_GUESS.max) / 2), label: 'tip.middle' },
	{ value: RATE_GUESS.max, label: 'tip.highest' },
];
