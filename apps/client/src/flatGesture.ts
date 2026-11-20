// How the flat drawing of a character moves while it plays a gesture: as the plaza moves the whole
// body for it, seen from the front, its lift a hop, its sway a roll about its feet, and its lean the
// body shortening toward them. The arms, which only the 3D character moves, stay. As keyframes for
// the drawing's `animate()`, so that the graphics card moves it; and the room over it they need.
import { SCALE } from '@partydita/plaza/body';
import {
	GESTURE_LIFT,
	GESTURE_PEAK,
	GESTURE_SECONDS,
	gestureBody,
	type GestureName,
} from '@partydita/plaza/gestures';

/**
 * How many keyframes each second of a gesture takes, each a little under two of the screen's
 * refreshes, met in straight lines between: close enough to its curves to read as them.
 */
const KEYFRAMES_PER_SECOND = 30;

/** To the ten-thousandth, as a CSS value writes it: never "-0", nor a number in exponent form. */
const css = (value: number): number => Math.round(value * 10_000) / 10_000 || 0;

/**
 * The drawing's transform for a body that lifts `hop` metres and leans and sways as far, on a
 * drawing `metres` tall, about the middle of its bottom edge, where its feet stand.
 */
function transformOf(
	{ hop, lean, sway }: { hop: number; lean: number; sway: number },
	metres: number,
): string {
	// The plaza rolls a body that sways one way counterclockwise as the camera sees it, and a CSS
	// rotation the same way clockwise.
	return `translateY(${css((-100 * hop) / metres)}%) rotate(${css(-sway)}rad) scaleY(${css(Math.cos(lean))})`;
}

/**
 * The keyframes of the flat drawing's motion for `gesture`, over `GESTURE_SECONDS`, on a drawing as
 * tall as `height` of the avatar's own units. With `still`, as with less motion, it holds the shape
 * the gesture holds all the way in, without moving, for the same time.
 */
export function flatGestureFrames(
	gesture: GestureName,
	still: boolean,
	height: number,
): Keyframe[] {
	const metres = height * SCALE;
	if (still) {
		const held = transformOf(gestureBody(gesture, GESTURE_PEAK, true), metres);
		return [{ transform: held }, { transform: held }];
	}
	const steps = Math.ceil(GESTURE_SECONDS * KEYFRAMES_PER_SECOND);
	return Array.from({ length: steps + 1 }, (_, i) => ({
		transform: transformOf(gestureBody(gesture, (i / steps) * GESTURE_SECONDS, false), metres),
	}));
}

/**
 * The share of its frame's height a flat drawing `height` of the avatar's own units tall stands in,
 * on its bottom edge: the rest, over it, is the room the highest a gesture lifts it takes, as the 3D
 * preview frames it.
 */
export function flatStand(height: number): number {
	return height / (height + GESTURE_LIFT / SCALE);
}
