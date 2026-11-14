// When a swipe down closes a sheet, or what closes as one: once it's gone far enough to be a swipe
// rather than a tap's wobble, past a third of its height, or on a quick flick down however short;
// never on a flick back up as the finger lets go, however far it went. Anything else springs it
// back. And how fast the finger went as it let go, from its last moments alone.

/** How far a swipe goes at least, in CSS pixels: less, as a tap's wobble, never closes anything. */
export const SWIPE_LEAST = 16;
/** The share of its height a swipe goes past to close it, however slowly. */
export const SWIPE_SHARE = 1 / 3;
/** How fast a flick goes at least, in CSS pixels a millisecond. */
export const FLICK_SPEED = 0.5;
/** How long before the finger's last point its speed is read over, in milliseconds. */
export const SPEED_SPAN = 100;

/** Where the finger was, down the screen in CSS pixels, and when, in milliseconds. */
export interface SwipePoint {
	readonly y: number;
	readonly at: number;
}

/**
 * How fast the finger went down as it reached its last point, in CSS pixels a millisecond, up
 * below zero: over the last `SPEED_SPAN`, so that a finger that stopped before it let go flicks
 * nothing. None with less than two points in that span.
 */
export function swipeSpeed(points: readonly SwipePoint[]): number {
	const last = points[points.length - 1];
	if (last === undefined) return 0;
	const first = points.find((point) => point.at >= last.at - SPEED_SPAN) ?? last;
	const span = last.at - first.at;
	return span > 0 ? (last.y - first.y) / span : 0;
}

/** A swipe as the finger lets go. */
export interface Swipe {
	/** How far down it went from where the finger landed, in CSS pixels. */
	readonly distance: number;
	/** The height of what it closes, in CSS pixels. */
	readonly height: number;
	/** How fast the finger went as it let go (`swipeSpeed`). */
	readonly speed: number;
}

/** Whether the swipe closes what it moved, rather than spring it back. */
export function swipeCloses({ distance, height, speed }: Swipe): boolean {
	if (distance < SWIPE_LEAST || speed <= -FLICK_SPEED) return false;
	return speed >= FLICK_SPEED || distance >= height * SWIPE_SHARE;
}
