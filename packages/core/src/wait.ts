// How a wait shows: nothing of its own to see while it's short, then the shape of what's coming,
// which stays a least time once shown so that it never flickers, then what came. Pure, on the
// page's timers and clock, injected, so that a test runs it on a fake clock.
import type { Timers } from './timers';

/** What a wait shows now. */
export type WaitLook =
	/**
	 * Waiting, for less than the delay so far: nothing shows but the words screen readers hear, the
	 * shape holding its place unseen.
	 */
	| 'unseen'
	/** Waiting past the delay, or until the shape has stayed its least: the shape of what's coming. */
	| 'shape'
	/** Not waiting: what came shows, or why it didn't. */
	| 'over';

export interface WaitOptions {
	/** How long a wait goes unseen, in milliseconds. */
	readonly delay: number;
	/** The least a shape that showed stays, in milliseconds. */
	readonly least: number;
	readonly timers: Timers;
	/** The time now, in milliseconds, on a clock that never goes back. */
	readonly now: () => number;
	/** Whether it waits as it starts. */
	readonly waiting: boolean;
	/**
	 * Whether the same shape showed already, as a frame's while the code that waits came: it shows
	 * again at once, and goes as soon as the wait is over, since it has stayed its least.
	 */
	readonly shown?: boolean;
	/** The look, each time it changes. */
	readonly onLook: (look: WaitLook) => void;
}

export interface Wait {
	/** What it shows now. */
	readonly look: WaitLook;
	/** Whether it waits now, each time that may have changed. */
	set(waiting: boolean): void;
	/** It's gone: its timer is cleared, and its look changes no more. */
	stop(): void;
}

export function createWait({
	delay,
	least,
	timers,
	now,
	waiting: waitingFirst,
	shown = false,
	onLook,
}: WaitOptions): Wait {
	let waiting = waitingFirst;
	let look: WaitLook = !waiting ? 'over' : shown ? 'shape' : 'unseen';
	// When the shape showed: long enough ago for one that showed before this wait began.
	let shownAt = now() - least;
	let timer: number | undefined;
	let stopped = false;

	const to = (next: WaitLook): void => {
		if (next === look) return;
		look = next;
		onLook(next);
	};
	const clear = (): void => {
		if (timer !== undefined) timers.clearTimeout(timer);
		timer = undefined;
	};
	const after = (ms: number, run: () => void): void => {
		clear();
		timer = timers.setTimeout(() => {
			timer = undefined;
			run();
		}, ms);
	};
	const showShape = (): void => {
		shownAt = now();
		to('shape');
	};

	if (look === 'unseen') after(delay, showShape);

	return {
		get look() {
			return look;
		},
		set(next) {
			if (stopped || next === waiting) return;
			waiting = next;
			if (waiting) {
				// A shape still staying its least stays on: the wait it shows goes on.
				if (look === 'shape') return clear();
				to('unseen');
				return after(delay, showShape);
			}
			if (look === 'unseen') {
				clear();
				return to('over');
			}
			const left = shownAt + least - now();
			if (left <= 0) to('over');
			else after(left, () => to('over'));
		},
		stop() {
			stopped = true;
			clear();
		},
	};
}
