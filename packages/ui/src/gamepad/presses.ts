// Turns the buttons held on each frame into presses: one per press, repeated while a direction is
// held.
import type { PadButton } from './mapping';

// A held direction moves again after this long, the way a held arrow key does.
export const REPEAT_DELAY_MS = 400;
// Then once every this long while it's still held.
export const REPEAT_INTERVAL_MS = 125;

const REPEATS: ReadonlySet<PadButton> = new Set(['up', 'down', 'left', 'right']);

/** Takes the buttons held now and the time in milliseconds, and gives the presses to act on. */
export type PressTracker = (held: ReadonlySet<PadButton>, now: number) => PadButton[];

/**
 * Gives a button once when it goes down. A direction comes again after REPEAT_DELAY_MS held, and
 * then every REPEAT_INTERVAL_MS. A and B never repeat: holding one presses once.
 */
export function createPressTracker(): PressTracker {
	// Each button held at the last call, with the time it next repeats.
	const repeatAt = new Map<PadButton, number>();
	return (held, now) => {
		for (const button of repeatAt.keys()) if (!held.has(button)) repeatAt.delete(button);
		const presses: PadButton[] = [];
		for (const button of held) {
			const due = repeatAt.get(button);
			if (due !== undefined && now < due) continue;
			presses.push(button);
			const wait = due === undefined ? REPEAT_DELAY_MS : REPEAT_INTERVAL_MS;
			repeatAt.set(button, REPEATS.has(button) ? now + wait : Infinity);
		}
		return presses;
	};
}
