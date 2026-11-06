// A way on screen, as the keys and the stick point it, and what two of them held at once point.

/** A way on screen: x to the right and y up, its length from 0 (still) to 1 (all the way). */
export interface ScreenDirection {
	readonly x: number;
	readonly y: number;
}

export const STILL: ScreenDirection = { x: 0, y: 0 };

export const isStill = (d: ScreenDirection): boolean => d.x === 0 && d.y === 0;

/** Both ways held at once, as the keys and a stick together: no longer than all the way. */
export function combine(a: ScreenDirection, b: ScreenDirection): ScreenDirection {
	const x = a.x + b.x;
	const y = a.y + b.y;
	const length = Math.hypot(x, y);
	return length > 1 ? { x: x / length, y: y / length } : { x, y };
}
