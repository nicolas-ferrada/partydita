// How each microgame's order says it's played, the same for every one: a finger that taps the screen
// once, with the tap's sound, the player's own press's. With less motion asked for, the finger keeps
// still. The times are shares of the order, whose length the view's speed sets, on the server's
// clock, so that the drawing and the sound go together; the sound is heard only through the game's.
import type { SoundEffect } from '@partydita/game-kit';
import { BEAT_LATE_MS, type BeatAt } from './beat';
import { playStartOf } from './block';
import { msOf } from './sim';

/** When the finger taps, and how long it stays down, as shares of the order. */
export const TAP_AT = 0.35;
export const TAP_DOWN = 0.2;

/** What the finger's tap plays: the player's own press's sound. */
export const TAP_SOUND: SoundEffect = 'tap';

/**
 * Whether the order's finger is down `at` of the way through it, from 0 to 1: never where it's
 * `still`, with less motion asked for.
 */
export function fingerDown(at: number, still: boolean): boolean {
	return !still && at >= TAP_AT && at < TAP_AT + TAP_DOWN;
}

/**
 * Follows the stage frame by frame, at `now` on the server's clock: plays `tap` once in each
 * microgame's order, as its finger comes down. One a frame finds too late, as after the page was
 * hidden, is let go, never played off its moment.
 */
export function followOrder(tap: () => void): (at: BeatAt, now: number) => void {
	let last: string | null = null;
	return ({ view, moment, slot }, now) => {
		if (moment.kind !== 'order' || slot === null) return;
		const start = view.startsAt + msOf(slot.at);
		const at = start + TAP_AT * (playStartOf(slot, view.startsAt) - start);
		if (now < at) return;
		const order = `${view.block}:${moment.i}`;
		if (order !== last && now - at < BEAT_LATE_MS) tap();
		last = order;
	};
}
