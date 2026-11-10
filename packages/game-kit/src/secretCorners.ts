// Where the secret card sits and how big it is: one of the screen's four corners, which "Move" steps
// through and a drag snaps to, remembered on the device; its size, from the screen's; and its spot
// in each corner, over the margin beside the game's place where the margin has room for it, as on a
// computer, where a streamer's webcam covers the window's corner, or else in the place's own corner,
// which the frame makes room for, along its side or its top or foot.
import type { GameMemory } from './memory';

/** A corner the card sits in. */
export type SecretCorner = 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left';

/** The corners in the order "Move" steps through them: clockwise, from the top left. */
export const CORNERS: readonly SecretCorner[] = [
	'top-left',
	'top-right',
	'bottom-right',
	'bottom-left',
];

/** Where the card sits until the player moves it: where a streamer's webcam most often goes. */
export const FIRST_CORNER: SecretCorner = 'bottom-right';

/** Where the device keeps the corner, in game-kit's memory, the same for every game. */
export const CORNER_KEY = 'secretCard.corner';

/** The space between the card and the edges it sits against, in CSS pixels. */
export const CARD_GAP = 8;

/**
 * The card's width at most and at least, "Move" beside it included, in CSS pixels: 240 on a
 * computer, a sixth of its 1440, which a webcam's usual box over a stream covers; less on a phone,
 * where three of 21's cards still read side by side.
 */
const WIDEST = 240;
const NARROWEST = 180;

/**
 * The card's width as a share of the screen's width, and at most of its height, between the two, so
 * that it grows with a computer's window and keeps a short one's room.
 */
const WIDTH_SHARE = 1 / 6;
const HEIGHT_SHARE = 0.4;

/** The card's height for its width: 132 for 240, nearly a webcam's 16:9. */
const SHAPE = 0.55;

/** A width and a height, in CSS pixels. */
export interface CardSize {
	readonly width: number;
	readonly height: number;
}

/** A box on the screen, in CSS pixels from its top left. */
export interface CardBox extends CardSize {
	readonly left: number;
	readonly top: number;
}

/** The card's spot in a corner, and whether it's over the margin beside the game's place. */
export interface CornerSpot extends CardBox {
	readonly overMargin: boolean;
}

const isCorner = (value: string | undefined): value is SecretCorner =>
	CORNERS.some((corner) => corner === value);

/** The corner the device keeps, or the first one where it keeps none. */
export function cornerIn(memory: GameMemory): SecretCorner {
	const kept = memory.get(CORNER_KEY);
	return isCorner(kept) ? kept : FIRST_CORNER;
}

/** Keeps `corner` on the device, where it can. */
export function keepCorner(memory: GameMemory, corner: SecretCorner): void {
	memory.set(CORNER_KEY, corner);
}

/** The corner after `corner`, as "Move" steps: clockwise, and round again. */
export function nextCorner(corner: SecretCorner): SecretCorner {
	return CORNERS[(CORNERS.indexOf(corner) + 1) % CORNERS.length] ?? FIRST_CORNER;
}

/** The card's size on a screen `width` by `height` CSS pixels, in whole pixels. */
export function cardSize({ width, height }: CardSize): CardSize {
	const wide = Math.round(
		Math.min(WIDEST, Math.max(NARROWEST, Math.min(width * WIDTH_SHARE, height * HEIGHT_SHARE))),
	);
	return { width: wide, height: Math.round(wide * SHAPE) };
}

/**
 * The narrowest the game's column gets beside the card, in CSS pixels: a small phone's width, which
 * every game's screen is laid out for.
 */
const NARROWEST_COLUMN = 360;

/** The room the card takes along one edge of the game's place, so many CSS pixels deep. */
export interface CardRoom {
	readonly edge: 'top' | 'bottom' | 'left' | 'right';
	readonly size: number;
}

/**
 * The room the card in `corner` takes in the game's `place`, where it sits in it: along its side,
 * where what's left beside it is still as wide as a small phone, as on a phone turned sideways, so
 * that the game keeps its height; or else along its top or its foot, as on a phone held upright.
 */
export function cardRoom(place: CardSize, size: CardSize, corner: SecretCorner): CardRoom {
	const across = size.width + 2 * CARD_GAP;
	if (place.width - across >= NARROWEST_COLUMN) {
		return { edge: corner.endsWith('right') ? 'right' : 'left', size: across };
	}
	return { edge: corner.startsWith('top') ? 'top' : 'bottom', size: size.height + 2 * CARD_GAP };
}

/**
 * The card's spot in each corner, on a screen `viewport` big, beside the game's `place` on it: at
 * the screen's corner where the margin on that side has room for the card and its gap on both
 * sides, and in the place's corner otherwise.
 */
export function cornerBoxes(
	viewport: CardSize,
	place: CardBox,
	size: CardSize,
): Record<SecretCorner, CornerSpot> {
	const spot = (corner: SecretCorner): CornerSpot => {
		const right = corner.endsWith('right');
		const bottom = corner.startsWith('bottom');
		const margin = right ? viewport.width - (place.left + place.width) : place.left;
		const overMargin = margin >= size.width + 2 * CARD_GAP;
		const within: CardBox = overMargin
			? { left: 0, top: 0, width: viewport.width, height: viewport.height }
			: place;
		return {
			left: right ? within.left + within.width - CARD_GAP - size.width : within.left + CARD_GAP,
			top: bottom ? within.top + within.height - CARD_GAP - size.height : within.top + CARD_GAP,
			...size,
			overMargin,
		};
	};
	return {
		'top-left': spot('top-left'),
		'top-right': spot('top-right'),
		'bottom-right': spot('bottom-right'),
		'bottom-left': spot('bottom-left'),
	};
}

/** The corner whose spot is nearest where the card was let go, middle to middle. */
export function nearestCorner(
	dropped: CardBox,
	spots: Readonly<Record<SecretCorner, CardBox>>,
): SecretCorner {
	const x = dropped.left + dropped.width / 2;
	const y = dropped.top + dropped.height / 2;
	const away = (corner: SecretCorner): number => {
		const spot = spots[corner];
		return Math.hypot(spot.left + spot.width / 2 - x, spot.top + spot.height / 2 - y);
	};
	return CORNERS.reduce((nearest, corner) => (away(corner) < away(nearest) ? corner : nearest));
}
