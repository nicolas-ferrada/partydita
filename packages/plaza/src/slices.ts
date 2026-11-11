// Long work cut into slices, the page taking a turn between them, so that building the plaza never
// holds it for long: a slow phone answers a tap and draws the screen meanwhile.

/**
 * How long a slice runs before the page takes a turn, in milliseconds: as long as a task may last
 * before the browser counts it a long one.
 */
export const SLICE_MS = 50;

export interface Slices {
	/**
	 * Called between two pieces of the work: once the slice has run its time, it gives the page a
	 * turn, and the next slice starts after it. Within the slice, it settles at once.
	 */
	pause(): Promise<void>;
}

export interface SlicesOptions {
	/** A clock in milliseconds, such as `performance.now()`. */
	readonly now: () => number;
	/** Settles in a task of its own, after whatever the page has waiting. */
	readonly nextTask: () => Promise<void>;
}

export function createSlices({ now, nextTask }: SlicesOptions): Slices {
	let start = now();
	return {
		async pause() {
			if (now() - start < SLICE_MS) return;
			await nextTask();
			start = now();
		},
	};
}

/**
 * The browser's next task: a message to the page itself, which, unlike a timer, the browser never
 * delays, nor holds back for a page in the background.
 */
export const browserNextTask = (): Promise<void> =>
	new Promise((resolve) => {
		const channel = new MessageChannel();
		channel.port1.onmessage = () => {
			channel.port1.close();
			resolve();
		};
		channel.port2.postMessage(null);
	});
