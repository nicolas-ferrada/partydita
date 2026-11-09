// How a card of 21 moves, as the production client's: it flies from the deck to its place, fading in
// as it turns straight, and turns over as it becomes known, the back turning edge on and the face
// turning in from there. Each is keyframes for the card's own `animate()`, so the graphics card
// moves it and the page lays nothing out again. Nothing waits for them, and with less motion neither
// plays: the card is there, face up or down.
import type { TwentyOneCard } from '@partydita/protocol';

/** How long a card takes to fly from the deck to its place. */
export const FLIGHT_MS = 380;

/** How long a card takes to turn over, both halves. */
export const FLIP_MS = 420;

/** How far a card is turned as it leaves the deck, in radians, straightening as it flies. */
const TURNED_RAD = 0.5;

/** Without a deck to fly from, it comes from up and to its right, by its own size. */
const ASIDE = { x: 1.6, y: -1.2 } as const;

/** The flight's curve: fast at first, settling at the end. */
const OUT_CUBIC = 'cubic-bezier(0.215, 0.61, 0.355, 1)';

/** How far the eye is from the card as it turns, in CSS pixels, as the production client's. */
const PERSPECTIVE_PX = 1000;

export interface Point {
	readonly x: number;
	readonly y: number;
}

/** A movement, as an element's `animate()` takes it. */
export interface Motion {
	readonly keyframes: Keyframe[];
	readonly options: KeyframeAnimationOptions;
}

/** To the hundredth of a pixel, which no screen shows, and never "-0". */
const hundredths = (pixels: number): number => Math.round(pixels * 100) / 100 || 0;

/**
 * A card's flight to its place, its top left on the page at `to`, from the deck's top left at
 * `from`, or from aside without one, after `delay` ms. Until it flies, it waits where it starts,
 * unseen, and it keeps nothing once it's in. None where it's there already (`delay` null), or with
 * less motion (`still`).
 */
export function flightOf({
	from,
	to,
	size,
	delay,
	still,
}: {
	readonly from: Point | null;
	readonly to: Point;
	readonly size: { readonly width: number; readonly height: number };
	readonly delay: number | null;
	readonly still: boolean;
}): Motion | null {
	if (delay === null || still) return null;
	const x = hundredths(from === null ? size.width * ASIDE.x : from.x - to.x);
	const y = hundredths(from === null ? size.height * ASIDE.y : from.y - to.y);
	return {
		keyframes: [
			{ transform: `translate(${x}px, ${y}px) rotate(${TURNED_RAD}rad)`, opacity: 0 },
			{ transform: 'translate(0px, 0px) rotate(0rad)', opacity: 1 },
		],
		options: { duration: FLIGHT_MS, delay, easing: OUT_CUBIC, fill: 'backwards' },
	};
}

/** Whether a card turns over: it was face down, and it's known now. */
export function turnsOver(was: TwentyOneCard | null, now: TwentyOneCard | null): boolean {
	return was === null && now !== null;
}

const turned = (degrees: number): Keyframe => ({
	transform: `perspective(${PERSPECTIVE_PX}px) rotateY(${degrees}deg)`,
});

/**
 * A card's flip, as its two halves, at a steady pace: the back turning edge on, then the face
 * turning in from there. None with less motion (`still`).
 */
export function flipOf(still: boolean): { readonly away: Motion; readonly back: Motion } | null {
	if (still) return null;
	const options = { duration: FLIP_MS / 2, easing: 'linear' };
	return {
		away: { keyframes: [turned(0), turned(90)], options },
		back: { keyframes: [turned(90), turned(0)], options },
	};
}
