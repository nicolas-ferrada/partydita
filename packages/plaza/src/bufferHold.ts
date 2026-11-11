// When the canvas's drawing buffer is made again at the host's size. On the graphics card, on every
// change. Where the plaza draws on the CPU, a new buffer holds the page for a tenth of a second or
// more, and a strip's move changes the host's size on every frame: there, the buffer it has is
// stretched over the host while it moves, and made again once the host holds its size.

/** How long the host's size holds before the buffer follows it, on the CPU, in milliseconds. */
export const HOLD_MS = 200;

/** A drawing buffer's size: the host's, in CSS pixels, and the pixel ratio it's drawn at. */
export interface BufferSize {
	readonly width: number;
	readonly height: number;
	readonly ratio: number;
}

export interface BufferHold {
	/**
	 * Told the size the buffer should have at `now`, in milliseconds: whether to make it at that size
	 * now. The first is made at once.
	 */
	due(size: BufferSize, now: number): boolean;
}

const same = (a: BufferSize, b: BufferSize | undefined): boolean =>
	b !== undefined && a.width === b.width && a.height === b.height && a.ratio === b.ratio;

/** Where `held`, as on the CPU, the buffer waits for the host's size to hold. */
export function createBufferHold(held: boolean): BufferHold {
	let made: BufferSize | undefined;
	let wanted: BufferSize | undefined;
	let since = 0;
	return {
		due(size, now) {
			if (!same(size, wanted)) {
				wanted = size;
				since = now;
			}
			if (same(size, made)) return false;
			if (made !== undefined && held && now - since < HOLD_MS) return false;
			made = size;
			return true;
		},
	};
}
