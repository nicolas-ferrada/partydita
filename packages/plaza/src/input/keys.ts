// The keys that walk the player, and the way on screen the held ones point.
import { STILL, type ScreenDirection } from './screen';

/**
 * Each walking key by where it sits on the keyboard (KeyboardEvent.code), whatever its layout
 * prints on it, and the way it points: the arrows, and W, A, S and D.
 */
const WAYS: ReadonlyMap<string, ScreenDirection> = new Map([
	['ArrowUp', { x: 0, y: 1 }],
	['KeyW', { x: 0, y: 1 }],
	['ArrowDown', { x: 0, y: -1 }],
	['KeyS', { x: 0, y: -1 }],
	['ArrowLeft', { x: -1, y: 0 }],
	['KeyA', { x: -1, y: 0 }],
	['ArrowRight', { x: 1, y: 0 }],
	['KeyD', { x: 1, y: 0 }],
]);

export const isWalkingKey = (code: string): boolean => WAYS.has(code);

/**
 * The way the held keys point: all the way while any of them points somewhere, diagonals too, and
 * still when they cancel out, as left and right together.
 */
export function keysDirection(held: Iterable<string>): ScreenDirection {
	let x = 0;
	let y = 0;
	for (const code of held) {
		const way = WAYS.get(code);
		if (!way) continue;
		x += way.x;
		y += way.y;
	}
	// An arrow and its letter held together point the same way, not twice as far.
	x = Math.sign(x);
	y = Math.sign(y);
	const length = Math.hypot(x, y);
	return length > 0 ? { x: x / length, y: y / length } : STILL;
}
