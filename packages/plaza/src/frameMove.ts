// Where the plaza draws on the page as its host changes shape: the host takes its new shape at once,
// and the picture moves there from the old one on the views' move, framed within a canvas that keeps
// the larger of the two for the length of the move, so that its drawing buffer is made once a move:
// as it starts, where the host grows, or as it ends, where it shrinks, once the picture fills the
// host and what covers the rest of the canvas, as the table's panel, shows no change.

/** A box on the page, in CSS pixels. */
export interface Rect {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
}

/** The views' move's clock. */
export interface MoveClock {
	/** Sets a move off, now, in place of the one under way. */
	start(): void;
	/** How far along the move is, eased as the page's own moves are: from 0, and 1 once it's over. */
	progress(): number;
	/** Stops the move under way, which is over. */
	stop(): void;
}

/** Where the plaza draws now. */
export interface Framed {
	/** Where its canvas is: the host's box, or while the picture moves, a box round its way. */
	readonly canvas: Rect;
	/** Where its picture shows, within the canvas. */
	readonly frame: Rect;
	/** Whether the picture is on its way from one of the host's shapes to another. */
	readonly moving: boolean;
}

export interface FrameMove {
	/**
	 * Told the host's box, where the plaza draws now. A new box sets the picture moving there from
	 * where it is, unless it's to `cut` to it, as for a window resized, which changes the host's shape
	 * on every frame of a drag.
	 */
	at(host: Rect, cut: boolean): Framed;
}

/** Whether `a` and `b` are the same box. */
export const sameRect = (a: Rect, b: Rect): boolean =>
	a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;

/** The box round both `a` and `b`. */
export function around(a: Rect, b: Rect): Rect {
	const left = Math.min(a.left, b.left);
	const top = Math.min(a.top, b.top);
	return {
		left,
		top,
		width: Math.max(a.left + a.width, b.left + b.width) - left,
		height: Math.max(a.top + a.height, b.top + b.height) - top,
	};
}

/** Whether `outer` holds all of `inner`. */
const holds = (outer: Rect, inner: Rect): boolean =>
	inner.left >= outer.left &&
	inner.top >= outer.top &&
	inner.left + inner.width <= outer.left + outer.width &&
	inner.top + inner.height <= outer.top + outer.height;

/** The box `k` of the way from `a` to `b`, each of its edges moving straight. */
export function mixRects(a: Rect, b: Rect, k: number): Rect {
	const mix = (from: number, to: number): number => from + (to - from) * k;
	const left = mix(a.left, b.left);
	const top = mix(a.top, b.top);
	return {
		left,
		top,
		width: mix(a.left + a.width, b.left + b.width) - left,
		height: mix(a.top + a.height, b.top + b.height) - top,
	};
}

/**
 * A frame that moves on `clock`'s move between the shapes its host takes. Where it's to `stretch`,
 * as where the plaza draws on the CPU, a picture growing past the canvas it has takes the canvas
 * along, rather than the box round its way: its drawing buffer, which a new size would make again,
 * is held meanwhile and stretched over it, so that each frame of the move draws only as many pixels
 * as before it set off.
 */
export function createFrameMove(clock: MoveClock, stretch = false): FrameMove {
	// The move under way, or the last one: over once the clock says so, or from a shape to itself.
	let state: { from: Rect; to: Rect; canvas: Rect } | undefined;
	return {
		at(host, cut) {
			if (!state || cut) {
				clock.stop();
				state = { from: host, to: host, canvas: host };
			} else if (!sameRect(host, state.to)) {
				const k = clock.progress();
				const here = k >= 1 ? state.to : mixRects(state.from, state.to, k);
				state = { from: here, to: host, canvas: state.canvas };
				clock.start();
			}
			const k = clock.progress();
			if (k >= 1 || sameRect(state.from, state.to)) {
				state = { from: state.to, to: state.to, canvas: state.to };
				return { canvas: state.to, frame: state.to, moving: false };
			}
			const frame = mixRects(state.from, state.to, k);
			// The canvas it has while that holds the picture, so that it isn't made again; else the box
			// round the whole way, which is the host's new one where the host grows into it: from the
			// move's second frame, the first having drawn the old shape, along with what the page does
			// as the views change. Or stretched, the picture's own.
			if (!holds(state.canvas, frame)) {
				state = { ...state, canvas: stretch ? frame : around(state.from, state.to) };
			}
			return { canvas: state.canvas, frame, moving: true };
		},
	};
}
