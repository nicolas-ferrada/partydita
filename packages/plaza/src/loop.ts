// The plaza's loop: a frame on every screen refresh its pace lets through while it runs, and
// nothing at all while stopped.

export interface Loop {
	start(): void;
	stop(): void;
	readonly running: boolean;
}

/** The browser's frame scheduling, which tests stand in for. */
export interface FrameScheduler {
	request(callback: (now: number) => void): number;
	cancel(id: number): void;
}

export const browserScheduler: FrameScheduler = {
	request: (callback) => requestAnimationFrame(callback),
	cancel: (id) => cancelAnimationFrame(id),
};

/** Which of the screen's refreshes the loop draws on. */
export interface Pace {
	/** Told of every refresh while the loop runs, at `now`: whether to draw on it. */
	due(now: number): boolean;
	/** The loop stopped, so the next refresh comes after a gap that says nothing of the screen. */
	pause(): void;
}

const EVERY_REFRESH: Pace = { due: () => true, pause: () => {} };

/**
 * Calls `frame` with the frame's time on every refresh between start() and stop() that `pace`
 * lets through: every one, unless it says otherwise.
 */
export function createLoop(
	frame: (now: number) => void,
	scheduler: FrameScheduler,
	pace: Pace = EVERY_REFRESH,
): Loop {
	let pending: number | undefined;
	const next = (now: number): void => {
		pending = scheduler.request(next);
		if (pace.due(now)) frame(now);
	};
	return {
		start() {
			if (pending === undefined) pending = scheduler.request(next);
		},
		stop() {
			if (pending === undefined) return;
			scheduler.cancel(pending);
			pending = undefined;
			pace.pause();
		},
		get running() {
			return pending !== undefined;
		},
	};
}
