// An action game's loop: its play moves in fixed steps, 60 to a second of the page's clock, as many
// each frame as the time since the frame before holds, whatever the screen's frame rate, and it's
// drawn once a frame, between its last step and the next, so that what moves stays smooth at any
// rate. The same steps from the same start reach the same state on every device. A gap longer than
// `MAX_GAP_MS`, as while the page was in the background, counts as that long, so that the play
// never races to catch up on it.

/** How many steps the play takes in a second. */
export const STEPS_PER_SECOND = 60;

/** How long a step is, in milliseconds. */
export const STEP_MS = 1000 / STEPS_PER_SECOND;

/** The longest gap between two frames that counts in full, in milliseconds: 15 steps. */
export const MAX_GAP_MS = 250;

// A whole step a rounding short of its time still counts, as the frames' times added up in
// floating point can fall a hair under a whole second.
const ROUNDING = 1e-9;

/**
 * How many whole steps `elapsed` milliseconds of play hold, and how far into the next one it is,
 * from 0 to 1.
 */
export function stepsIn(elapsed: number): { readonly steps: number; readonly alpha: number } {
	const exact = (elapsed * STEPS_PER_SECOND) / 1000;
	const steps = Math.floor(exact + ROUNDING);
	return { steps, alpha: Math.min(1, Math.max(0, exact - steps)) };
}

/** The page's frames: `requestAnimationFrame` and `cancelAnimationFrame`, or a test's. */
export interface Frames {
	request(run: (time: number) => void): number;
	cancel(id: number): void;
}

export interface StepLoopOptions {
	/** Moves the play one step on: `step` is how many ran before it, from 0. */
	readonly step: (step: number) => void;
	/**
	 * Draws the play, `alpha` of the way from its last step to the next, from 0 to 1, once a frame,
	 * after the frame's steps.
	 */
	readonly draw: (alpha: number) => void;
	/** The page's frames. The browser's when left out. */
	readonly frames?: Frames;
}

export interface StepLoop {
	/**
	 * How many steps have run, so that the play can tell how far it is, as to catch up with a clock
	 * of its own, the same way on every device.
	 */
	readonly steps: number;
	/** Stops it for good: no step runs and nothing is drawn after it, in this frame either. */
	stop(): void;
}

const browserFrames = (): Frames => ({
	request: (run) => requestAnimationFrame(run),
	cancel: (id) => cancelAnimationFrame(id),
});

/** Starts the loop, from its next frame: the play's time counts from that frame's. */
export function startStepLoop({ step, draw, frames = browserFrames() }: StepLoopOptions): StepLoop {
	let last: number | undefined;
	let elapsed = 0;
	let steps = 0;
	let stopped = false;
	let id: number | undefined;

	const frame = (time: number): void => {
		// Asked for before the play runs, so that a step that throws doesn't stop the loop for good.
		id = frames.request(frame);
		if (last !== undefined) elapsed += Math.min(MAX_GAP_MS, Math.max(0, time - last));
		last = time;
		const due = stepsIn(elapsed);
		while (!stopped && steps < due.steps) {
			// Counted before it runs, so that one that throws isn't run again.
			steps += 1;
			step(steps - 1);
		}
		if (!stopped) draw(due.alpha);
	};

	id = frames.request(frame);
	return {
		get steps() {
			return steps;
		},
		stop() {
			stopped = true;
			if (id !== undefined) frames.cancel(id);
			id = undefined;
		},
	};
}
