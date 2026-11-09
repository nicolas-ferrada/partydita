// How the duel draws its two halves in the place it has, as the production client's: a half lower
// than its short half is compact, its words smaller and the player's pick a check before them
// rather than a badge, and the disc on the seam smaller; how big a half's words are in its form,
// smaller still under the reveal's share; and what a screen reader says of a half.
import { TILE_LETTERS, type KitTranslate } from '@partydita/game-kit';
import type { DilemmaSide } from '@partydita/protocol';

/** Between the two halves, in CSS pixels. */
export const DUEL_GAP = 12;

/** A half lower than this, in CSS pixels, is compact: the production client's short half. */
const COMPACT_UNDER = 170;

/**
 * How a half looks:
 * - `open`: as it is, before the player picks;
 * - `mine`: the player's pick, ringed in white, with its badge or its check;
 * - `other`: faded, as the side the player didn't pick, or both to one who watches;
 * - `lose`: washed out, as the side fewer picked, at the reveal.
 */
export type HalfLook = 'open' | 'mine' | 'other' | 'lose';

/**
 * Whether the halves are compact in a duel `height` tall, side by side or one over the other: full
 * until the duel is measured.
 */
export function compactOf(height: number | undefined, sideBySide: boolean): boolean {
	if (height === undefined || height <= 0) return false;
	return (sideBySide ? height : (height - DUEL_GAP) / 2) < COMPACT_UNDER;
}

/** How big the disc on the seam is, in CSS pixels: bigger side by side, and smaller compact. */
export function discSize(sideBySide: boolean, compact: boolean): number {
	if (compact) return 44;
	return sideBySide ? 92 : 68;
}

/**
 * How big a half's words are, in CSS pixels, before they're drawn smaller to fit: bigger side by
 * side; smaller under what leads them, as the reveal's share; and on a compact half, a fifth smaller,
 * or the reveal's 20 px, and no bigger than 22 px where the half has less than 90 px of `room` inside.
 */
export function wordsSize(half: {
	readonly sideBySide: boolean;
	readonly compact: boolean;
	readonly revealed: boolean;
	/** The height inside the half, in CSS pixels, once it's measured. */
	readonly room: number | undefined;
}): number {
	const size = half.sideBySide ? 34 : 26;
	if (!half.compact) return half.revealed ? size * 0.72 : size;
	if (half.revealed) return 20;
	const smaller = size * 0.8;
	return half.room !== undefined && half.room < 90 && smaller > 22 ? 22 : smaller;
}

/**
 * What a screen reader says of the half of `side`: its letter and its words, then what else stands,
 * as that it's the player's pick.
 */
export function halfLabel(
	kit: KitTranslate,
	side: DilemmaSide,
	text: string,
	...more: readonly string[]
): string {
	return [kit('kit.option', { letter: TILE_LETTERS[side], text }), ...more].join('. ');
}
