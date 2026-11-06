// The plaza's clock: it moves forward only by each frame's time, so nothing animated ever jumps.

/** The longest step a frame may take, in seconds: a stall plays on as a slower frame, not a jump. */
export const MAX_STEP = 0.1;

/** The step of the first frame after a start, when there's no previous frame to measure from. */
export const FIRST_STEP = 1 / 60;

export interface Clock {
	/** The step since the previous frame and the time after it, both in seconds. */
	tick(now: number): { readonly dt: number; readonly time: number };
	/** Forgets the previous frame, so a pause doesn't count as time: the next tick takes a first step. */
	pause(): void;
}

export function createClock(): Clock {
	let last: number | undefined;
	let time = 0;
	return {
		tick(now) {
			const dt =
				last === undefined ? FIRST_STEP : Math.min(MAX_STEP, Math.max(0, (now - last) / 1000));
			last = now;
			time += dt;
			return { dt, time };
		},
		pause() {
			last = undefined;
		},
	};
}
