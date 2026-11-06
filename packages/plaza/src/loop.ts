// The plaza's loop: a frame on every screen refresh while it runs, and nothing at all while stopped.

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

/** Calls `frame` with the frame's time on every refresh between start() and stop(). */
export function createLoop(frame: (now: number) => void, scheduler: FrameScheduler): Loop {
	let pending: number | undefined;
	const next = (now: number): void => {
		pending = scheduler.request(next);
		frame(now);
	};
	return {
		start() {
			if (pending === undefined) pending = scheduler.request(next);
		},
		stop() {
			if (pending === undefined) return;
			scheduler.cancel(pending);
			pending = undefined;
		},
		get running() {
			return pending !== undefined;
		},
	};
}
