// Drawing without a pointer, with the keys or a gamepad: a pen that the arrows or the d-pad move a
// step at a time, and that draws while Space, Enter or A is held. The held direction's repeats move
// it on, as a held key's do.
import { SIDE } from './drawing';

export type Direction = 'up' | 'down' | 'left' | 'right';

/** How far one press moves the pen, in units. */
export const CURSOR_STEP = 8;

/** Where the pen starts: the square's middle. */
export const CURSOR_START: readonly [number, number] = [SIDE / 2, SIDE / 2];

const ARROWS: Readonly<Record<string, Direction>> = {
	ArrowUp: 'up',
	ArrowDown: 'down',
	ArrowLeft: 'left',
	ArrowRight: 'right',
};

/** The direction a key moves the pen in, if it's an arrow. */
export function directionOfKey(key: string): Direction | undefined {
	return ARROWS[key];
}

/** Whether a key puts the pen down while it's held. */
export function isPenKey(key: string): boolean {
	return key === ' ' || key === 'Enter';
}

/** The pen moved a step in `direction`, kept on the square. */
export function stepped(
	[x, y]: readonly [number, number],
	direction: Direction,
	step: number = CURSOR_STEP,
): [number, number] {
	const keep = (n: number): number => Math.min(SIDE, Math.max(0, n));
	switch (direction) {
		case 'up':
			return [x, keep(y - step)];
		case 'down':
			return [x, keep(y + step)];
		case 'left':
			return [keep(x - step), y];
		case 'right':
			return [keep(x + step), y];
	}
}
