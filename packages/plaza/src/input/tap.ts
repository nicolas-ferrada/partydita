// What makes a press a tap: let go soon and near where it went down, which a drag or a long press
// isn't.

/** How far a tap may stray, in CSS pixels, and how long it may last, in milliseconds. */
export const TAP = { slop: 9, ms: 700 } as const;

/** Follows one press at a time, from going down to being let go. */
export interface TapTracker {
	/** Press `id` went down at (x, y), at `time` in milliseconds. */
	down(id: number, x: number, y: number, time: number): void;
	/** Press `id` moved to (x, y). */
	move(id: number, x: number, y: number): void;
	/** Press `id` was let go at (x, y), at `time`: whether that ends a tap. */
	up(id: number, x: number, y: number, time: number): boolean;
	/** The press was taken over, as by a browser's gesture: it's no tap. */
	cancel(): void;
}

export function createTapTracker(): TapTracker {
	let press: { id: number; x: number; y: number; time: number; strayed: boolean } | null = null;
	const strays = (x: number, y: number): boolean =>
		press !== null && Math.hypot(x - press.x, y - press.y) > TAP.slop;
	return {
		down(id, x, y, time) {
			press = { id, x, y, time, strayed: false };
		},
		move(id, x, y) {
			if (press?.id === id && strays(x, y)) press.strayed = true;
		},
		up(id, x, y, time) {
			if (press?.id !== id) return false;
			const tap = !press.strayed && !strays(x, y) && time - press.time <= TAP.ms;
			press = null;
			return tap;
		},
		cancel() {
			press = null;
		},
	};
}
