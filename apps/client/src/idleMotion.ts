// A character's idle life where the plaza doesn't move it, as over the entry: its breath and its sway,
// as the plaza's avatars have them while they stand, each a loop of keyframes for `animate()` on
// what holds the drawing, 3D or flat, so that the graphics card moves it and nothing draws it again.
// Each goes from one end to the other and back, easing in and out at each, which is how a sine goes.
import { BREATH, SWAY, SWAY_RATE } from '@partydita/plaza/pose';

/** One idle loop: its two ends, and how long it takes from one to the other. */
export interface IdleLoop {
	readonly frames: Keyframe[];
	readonly seconds: number;
}

/** To the ten-thousandth, as a CSS value writes it: never "-0", nor a number in exponent form. */
const css = (value: number): number => Math.round(value * 10_000) / 10_000 || 0;

/** The time half a cycle at `rate` radians a second takes, in seconds. */
const half = (rate: number): number => Math.PI / rate;

/** The breath: from all the way out, a little shorter and wider, to all the way in. */
export const BREATH_LOOP: IdleLoop = {
	frames: [
		{ transform: `scale(${css(1 + BREATH.across)}, ${css(1 - BREATH.up)})` },
		{ transform: `scale(${css(1 - BREATH.across)}, ${css(1 + BREATH.up)})` },
	],
	seconds: half(BREATH.rate),
};

/** The sway: rolled to one side about its feet, then to the other. */
export const SWAY_LOOP: IdleLoop = {
	frames: [{ transform: `rotate(${css(-SWAY)}rad)` }, { transform: `rotate(${css(SWAY)}rad)` }],
	seconds: half(SWAY_RATE),
};

/**
 * Plays `loop` on `element` for as long as it's there, unless `still`, as with less motion, where it
 * holds still: what `{@attach}` takes, returning what stops it.
 */
export function playIdle(
	element: HTMLElement,
	loop: IdleLoop,
	still: boolean,
): (() => void) | void {
	if (still) return;
	const motion = element.animate(loop.frames, {
		duration: loop.seconds * 1000,
		iterations: Infinity,
		direction: 'alternate',
		easing: 'ease-in-out',
	});
	return () => motion.cancel();
}
