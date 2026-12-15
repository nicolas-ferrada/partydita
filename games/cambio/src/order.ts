// How each microgame's order says the way it's played, the same for every microgame played the
// same way, as the rules name it (`MICROGAME[id].control`): its finger presses down at the same
// moment in both; a hold's then stays down as a ring fills around it, and a tap's lifts and taps
// again. A hold's press plays the reveal's rising sweep, which lasts about as long as the ring takes
// to fill; each of a tap's two presses plays the tap, the player's own press's sound. With less
// motion asked for, nothing moves: a hold's finger shows down in its full ring, and a tap's up, with
// none. The times are shares of the order, whose length the view's speed sets, on the server's
// clock, so that the drawing and the sounds go together; the sounds are heard only through the
// game's sound.
import type { SoundEffect } from '@partydita/game-kit';
import { BEAT_LATE_MS, jingleRateOf, type BeatAt } from './beat';
import { playStartOf } from './block';
import { MICROGAME, msOf, type Control } from './sim';

/** When the finger first presses, as a share of the order: the same for a hold and a tap. */
export const PRESS_AT = 0.1;

/** When a tap's finger presses again, and how long each of its presses lasts, as shares. */
export const AGAIN_AT = 0.5;
export const TAP_DOWN = 0.2;

/** When a hold's ring is full, as a share: it fills evenly from the press. */
export const FULL_AT = 0.9;

/** What a hold's press plays: a rising sweep, 0.42 s at ×1.0. */
export const HOLD_SOUND: SoundEffect = 'reveal';

/** What each of a tap's presses plays: the player's own press's sound. */
export const TAP_SOUND: SoundEffect = 'tap';

/** How the order's control looks at a moment. */
export interface OrderLook {
	/** The finger is down. */
	readonly pressed: boolean;
	/** How full a hold's ring is, from 0 to 1, or null for a tap, which has none. */
	readonly ring: number | null;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/** When the finger presses, as shares of the order: once for a hold, twice for a tap. */
export function pressesOf(control: Control): readonly number[] {
	return control === 'hold' ? [PRESS_AT] : [PRESS_AT, AGAIN_AT];
}

/**
 * How the order of a microgame played by `control` looks `at` of the way through it, from 0 to 1,
 * or `still`, with less motion asked for.
 */
export function orderLook(control: Control, at: number, still: boolean): OrderLook {
	if (control === 'hold') {
		if (still) return { pressed: true, ring: 1 };
		return { pressed: at >= PRESS_AT, ring: clamp((at - PRESS_AT) / (FULL_AT - PRESS_AT)) };
	}
	if (still) return { pressed: false, ring: null };
	return {
		pressed: pressesOf(control).some((from) => at >= from && at < from + TAP_DOWN),
		ring: null,
	};
}

/** What the order plays. */
export interface OrderSounds {
	/** A hold's press, at `rate` times its own speed and pitch. */
	hold(rate: number): void;
	/** One of a tap's presses. */
	tap(): void;
}

/**
 * Follows the stage frame by frame, at `now` on the server's clock: each press of each microgame's
 * order as it comes, once. A press a frame finds too late, as after the page was hidden, is let go,
 * never played off its moment. A hold's sweep plays as much faster, and so higher, as the order is
 * shorter, as the jingle does, so that it fits the ring's fill at every speed.
 */
export function followOrder(sounds: OrderSounds): (at: BeatAt, now: number) => void {
	let last: string | null = null;
	return ({ view, moment, slot }, now) => {
		if (moment.kind !== 'order' || slot === null) return;
		const start = view.startsAt + msOf(slot.at);
		const length = playStartOf(slot, view.startsAt) - start;
		const { control } = MICROGAME[slot.id];
		// The last press by now, if any has come.
		let k = -1;
		let at = now;
		for (const [j, share] of pressesOf(control).entries()) {
			const time = start + share * length;
			if (time > now) break;
			k = j;
			at = time;
		}
		if (k < 0) return;
		const press = `${view.block}:${moment.i}:${k}`;
		if (press !== last && now - at < BEAT_LATE_MS) {
			if (control === 'hold') sounds.hold(jingleRateOf(view.speed));
			else sounds.tap();
		}
		last = press;
	};
}
