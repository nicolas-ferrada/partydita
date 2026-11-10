// 21's hand as the secret card holds it: the game's own cards overlapping as a row of them does,
// each turned a little apart about a point under the hand, as a hand of cards is held, the middle
// upright, and as big as the room lets them be, up to the widest asked for.
import { cardHeight, cardLeft } from './row';

/** How far apart two cards turn, and the outer ones at most, in degrees. */
const STEP_DEG = 6;
const MOST_DEG = 12;

/** Where each card turns about: under its middle, so many of its heights from its top. */
export const FAN_PIVOT = 1.6;

/** The width the fan is laid out at before it's scaled to its room. */
const UNIT = 100;

/** A width and a height, in CSS pixels. */
export interface FanSize {
	readonly width: number;
	readonly height: number;
}

/** A card of the fan: where its box lies in the fan's, before it turns, and how far it turns. */
export interface FanCard {
	readonly left: number;
	readonly top: number;
	/** Clockwise, in degrees, about `FAN_PIVOT`. */
	readonly angle: number;
}

export interface Fan {
	/** Each card's width, in CSS pixels. */
	readonly width: number;
	/** The whole fan's size, as its cards lie turned. */
	readonly box: FanSize;
	readonly cards: readonly FanCard[];
}

/** To the hundredth of a pixel, which no screen shows, and never "-0". */
const hundredths = (value: number): number => Math.round(value * 100) / 100 || 0;

/**
 * `count` cards fanned in `room`, each card no wider than `widest`. A room not laid out yet is an
 * endless one, and the cards are the widest until it is.
 */
export function fanOf(count: number, room: FanSize, widest: number): Fan {
	const none: Fan = { width: 0, box: { width: 0, height: 0 }, cards: [] };
	if (count <= 0 || room.width <= 0 || room.height <= 0) return none;
	const height = cardHeight(UNIT);
	const step = count > 1 ? Math.min(STEP_DEG, (2 * MOST_DEG) / (count - 1)) : 0;
	const laid = Array.from({ length: count }, (_, index) => {
		const left = cardLeft(index, UNIT, true);
		const angle = (index - (count - 1) / 2) * step;
		const turn = (angle * Math.PI) / 180;
		const pivot = { x: left + UNIT / 2, y: height * FAN_PIVOT };
		const corners = [
			[left, 0],
			[left + UNIT, 0],
			[left, height],
			[left + UNIT, height],
		].map(([x = 0, y = 0]) => ({
			x: pivot.x + (x - pivot.x) * Math.cos(turn) - (y - pivot.y) * Math.sin(turn),
			y: pivot.y + (x - pivot.x) * Math.sin(turn) + (y - pivot.y) * Math.cos(turn),
		}));
		return { left, angle, corners };
	});
	const xs = laid.flatMap(({ corners }) => corners.map(({ x }) => x));
	const ys = laid.flatMap(({ corners }) => corners.map(({ y }) => y));
	const left = Math.min(...xs);
	const top = Math.min(...ys);
	const wide = Math.max(...xs) - left;
	const tall = Math.max(...ys) - top;
	const scale = Math.min(room.width / wide, room.height / tall, widest / UNIT);
	return {
		width: hundredths(UNIT * scale),
		box: { width: hundredths(wide * scale), height: hundredths(tall * scale) },
		cards: laid.map((card) => ({
			left: hundredths((card.left - left) * scale),
			top: hundredths(-top * scale),
			angle: hundredths(card.angle),
		})),
	};
}
