// A character's preview's gesture over time: a frame on every screen refresh while one plays, its
// shape held with less motion and no frame in between, and nothing at all once it's over.
import { GESTURE_SECONDS, type GestureName } from './avatars/gestures';
import { createLoop, type FrameScheduler } from './loop';

/** What the preview draws of a gesture on one frame. */
export interface GestureFrame {
	readonly gesture: GestureName;
	/** How far in it is, in seconds. */
	readonly age: number;
	/** Whether it holds its shape still, as with less motion. */
	readonly still: boolean;
}

/** The page's clock and timers, which tests stand in for. */
export interface Clock {
	/** Now, in milliseconds, on the clock the screen's refreshes are timed by. */
	now(): number;
	/** Calls `callback` in `ms` milliseconds; the function returned cancels it. */
	after(ms: number, callback: () => void): () => void;
}

export const browserClock: Clock = {
	now: () => performance.now(),
	after: (ms, callback) => {
		const id = setTimeout(callback, ms);
		return () => clearTimeout(id);
	},
};

export interface PreviewPlayer {
	/**
	 * Plays `gesture` from `age` seconds in, over one under way: `draw` gets a frame on every screen
	 * refresh until it ends, then null. With `still`, it gets the gesture once, and null at its end,
	 * with no frame in between. Over already, it plays nothing, and one under way goes on.
	 */
	play(gesture: GestureName, age: number, still: boolean): void;
	/** The gesture as it is now, or null when none plays. */
	now(): GestureFrame | null;
	/** Ends the gesture under way without drawing, as the preview goes. */
	stop(): void;
}

export function createPreviewPlayer(
	draw: (frame: GestureFrame | null) => void,
	scheduler: FrameScheduler,
	clock: Clock,
): PreviewPlayer {
	let playing: {
		readonly gesture: GestureName;
		readonly since: number;
		readonly still: boolean;
	} | null = null;
	let cancelEnd: (() => void) | undefined;
	const frameAt = (time: number): GestureFrame | null => {
		if (playing === null) return null;
		const age = (time - playing.since) / 1000;
		if (age >= GESTURE_SECONDS) return null;
		// A refresh can be timed a hair before the moment it was asked for.
		return { gesture: playing.gesture, age: Math.max(0, age), still: playing.still };
	};
	const stop = (): void => {
		playing = null;
		loop.stop();
		cancelEnd?.();
		cancelEnd = undefined;
	};
	const loop = createLoop((time) => {
		const frame = frameAt(time);
		if (frame === null) stop();
		draw(frame);
	}, scheduler);
	return {
		play(gesture, age, still) {
			if (!(age < GESTURE_SECONDS)) return;
			stop();
			playing = { gesture, since: clock.now() - Math.max(0, age) * 1000, still };
			if (!still) {
				loop.start();
				return;
			}
			draw(frameAt(clock.now()));
			cancelEnd = clock.after((GESTURE_SECONDS - Math.max(0, age)) * 1000, () => {
				stop();
				draw(null);
			});
		},
		now: () => frameAt(clock.now()),
		stop,
	};
}
