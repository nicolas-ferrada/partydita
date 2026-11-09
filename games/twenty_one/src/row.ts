// How 21's cards lie, as the production client lays them out: each card's size, and a row's, its
// cards side by side a little apart, or overlapping, everyone else's always and the player's own
// once they're too many.

/** The cards' widths: the player's own, everyone else's, and the deck's. */
export const CARD_WIDTHS = { own: 60, others: 30, deck: 34 } as const;

/** A card's height, for each pixel of its width. */
const RATIO = 1.4;

/** The gap between two cards side by side. */
const GAP = 6;

/** How much of a card's width shows under the next, where they overlap. */
const SHOWS = 0.55;

/** The most cards the player's own hand lays side by side: past them, they overlap. */
const OWN_SIDE_BY_SIDE = 4;

/** To the hundredth of a pixel, which no screen shows. */
const hundredths = (pixels: number): number => Math.round(pixels * 100) / 100;

/** A card's height, for its width. */
export function cardHeight(width: number): number {
	return hundredths(width * RATIO);
}

/** Whether a row of `count` cards overlaps: everyone else's always, the player's own past four. */
export function overlaps(count: number, own: boolean): boolean {
	return !own || count > OWN_SIDE_BY_SIDE;
}

/** Where card `index` of a row lies, from 0, from the row's left. */
export function cardLeft(index: number, width: number, overlap: boolean): number {
	return hundredths((overlap ? width * SHOWS : width + GAP) * index);
}

/** A row's width, for `count` cards `width` wide. */
export function rowWidth(count: number, width: number, overlap: boolean): number {
	return count === 0 ? 0 : hundredths(cardLeft(count - 1, width, overlap) + width);
}
