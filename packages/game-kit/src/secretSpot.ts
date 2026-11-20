// Where the secret card sits and how big it is: wherever the player puts it, kept on the device as a
// share of the room it has across and down the screen, the same for every game, so that a resize,
// or a phone turning, keeps it in the same part of the screen. It's always whole where it can go:
// anywhere on the screen where the game's place leaves a margin beside it, as on a computer, whose
// plaza's column beside the game it may cover; or else within the place, as on a phone, under the
// strip, which would cover it, and where the strip covers its spot, just under it. Until the player
// moves it, it sits at the bottom: at the left over a computer's plaza, at the right over a phone's
// game. Its size follows the screen's.
import type { GameMemory } from './memory';

/** Where the device keeps the spot, in game-kit's memory, the same for every game. */
export const SPOT_KEY = 'secretCard.spot';

/** The space the card keeps from the edges of where it can go, in CSS pixels. */
export const CARD_GAP = 8;

/** How far a press of an arrow or the d-pad moves the card, in CSS pixels. */
export const NUDGE_PX = 16;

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

/**
 * Where the card sits, as a share of the room it has across (`x`) and down (`y`) the screen: 0
 * against the left or the top, 1 against the right or the foot.
 */
export interface CardSpot {
	readonly x: number;
	readonly y: number;
}

/** A way an arrow or the d-pad moves the card. */
export type Nudge = 'up' | 'down' | 'left' | 'right';

/** A share as the device keeps it, from 0 to 1, or undefined for anything else. */
const shareIn = (text: string): number | undefined => {
	const value = text.trim() === '' ? NaN : Number(text);
	return value >= 0 && value <= 1 ? value : undefined;
};

/**
 * The spot the device keeps, or null where it keeps none it can read, as before the player first
 * moves the card, which then sits at its first spot (`firstSpot`).
 */
export function spotIn(memory: GameMemory): CardSpot | null {
	const kept = memory.get(SPOT_KEY)?.split(',');
	if (kept?.length !== 2) return null;
	const [x, y] = kept.map(shareIn);
	return x === undefined || y === undefined ? null : { x, y };
}

/** Keeps `spot` on the device, where it can, to a ten-thousandth, a pixel's tenth on any screen. */
export function keepSpot(memory: GameMemory, spot: CardSpot): void {
	const round = (value: number): number => Math.round(value * 10_000) / 10_000;
	memory.set(SPOT_KEY, `${round(spot.x)},${round(spot.y)}`);
}

/** The card's size on a screen `width` by `height` CSS pixels, in whole pixels. */
export function cardSize({ width, height }: CardSize): CardSize {
	const wide = Math.round(
		Math.min(WIDEST, Math.max(NARROWEST, Math.min(width * WIDTH_SHARE, height * HEIGHT_SHARE))),
	);
	return { width: wide, height: Math.round(wide * SHAPE) };
}

/**
 * Where the card goes on a screen: the screen's size, which the spot is a share of; the card's
 * size; and where the card can go, the whole screen, or else the game's place on it, from whose top
 * left the card is then placed, so that it moves with the place as the place slides in or the strip
 * over it changes.
 */
export interface CardArea {
	readonly screen: CardSize;
	readonly card: CardSize;
	/** Where the card can go, in CSS pixels from the screen's top left. */
	readonly within: CardBox;
	/** It can go anywhere on the screen, rather than only within the game's place. */
	readonly whole: boolean;
}

/**
 * Where the card goes on a `screen`, beside the game's `place` on it: anywhere on the screen where
 * the place leaves a margin on either side that the card fits in with its gap on both sides, as the
 * plaza's column beside the game's panel on a computer; or else only within the place, as under
 * the strip on a phone, which would cover the card. With no place known yet, anywhere.
 */
export function cardArea(screen: CardSize, place: CardBox | null): CardArea {
	const card = cardSize(screen);
	const anywhere: CardArea = {
		screen,
		card,
		within: { left: 0, top: 0, width: screen.width, height: screen.height },
		whole: true,
	};
	if (place === null) return anywhere;
	const margin = Math.max(place.left, screen.width - (place.left + place.width));
	if (margin >= card.width + 2 * CARD_GAP) return anywhere;
	// The place reaches the screen's foot, as the app lays a game out under its strip: how tall it is
	// can be read at any time, but where its top is can't while it slides in or the strip changes.
	const within = {
		left: place.left,
		top: screen.height - place.height,
		width: place.width,
		height: place.height,
	};
	return { screen, card, within, whole: false };
}

/**
 * Where the card sits in `area` until the player moves it: at the bottom, where a streamer's webcam
 * most often goes; at the left where it can go anywhere on the screen, as on a computer, over the
 * plaza beside the game; and at the right within the game's place, as on a phone, over the game's
 * foot, which the game leaves room under to scroll clear of it (`secretRoom.ts`).
 */
export function firstSpot(area: CardArea): CardSpot {
	return { x: area.whole ? 0 : 1, y: 1 };
}

/** The room the card has to move across and down on the screen, never less than none. */
const roomOn = ({ screen, card }: CardArea): CardSize => ({
	width: Math.max(0, screen.width - card.width - 2 * CARD_GAP),
	height: Math.max(0, screen.height - card.height - 2 * CARD_GAP),
});

/** `at`, from the top left of where the card can go, kept so that the card is whole there. */
const keptWhole = (at: number, length: number, side: number): number =>
	Math.max(CARD_GAP, Math.min(at, length - side - CARD_GAP));

/**
 * The card's box at `spot`, from the top left of where it can go, in whole pixels: where the spot
 * puts it on the screen, or as near as it's whole where it can go, as just under a phone's strip
 * that covers that part of the screen.
 */
export function cardBox(spot: CardSpot, area: CardArea): CardBox {
	const room = roomOn(area);
	const { within, card } = area;
	return {
		left: Math.round(
			keptWhole(CARD_GAP + spot.x * room.width - within.left, within.width, card.width),
		),
		top: Math.round(
			keptWhole(CARD_GAP + spot.y * room.height - within.top, within.height, card.height),
		),
		...card,
	};
}

/**
 * The spot of the card whose top left is at `at` from the top left of where it can go, kept whole
 * there: a card dragged past an edge stays against it. Where there's no room to move across or down
 * the screen, it's 0 that way.
 */
export function spotAt(
	at: { readonly left: number; readonly top: number },
	area: CardArea,
): CardSpot {
	const room = roomOn(area);
	const { within, card } = area;
	const share = (from: number, length: number): number =>
		length > 0 ? Math.min(1, Math.max(0, (from - CARD_GAP) / length)) : 0;
	return {
		x: share(within.left + keptWhole(at.left, within.width, card.width), room.width),
		y: share(within.top + keptWhole(at.top, within.height, card.height), room.height),
	};
}

/** The spot `NUDGE_PX` from where the card shows at `spot` in the way `nudge` says, kept whole. */
export function nudged(spot: CardSpot, nudge: Nudge, area: CardArea): CardSpot {
	const { left, top } = cardBox(spot, area);
	const across = nudge === 'left' ? -NUDGE_PX : nudge === 'right' ? NUDGE_PX : 0;
	const down = nudge === 'up' ? -NUDGE_PX : nudge === 'down' ? NUDGE_PX : 0;
	const next = spotAt({ left: left + across, top: top + down }, area);
	// Only the way it moves changes: the other share stays as it was, never rounded to a pixel.
	return across === 0 ? { x: spot.x, y: next.y } : { x: next.x, y: spot.y };
}
