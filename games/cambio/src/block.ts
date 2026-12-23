// Where a block stands on the server's clock: its microgames' slots, as the shared simulation
// schedules them from the view, and which one shows at a given time, and how, its order, its play,
// at which step, or its payoff, and until when it stays on screen once the next block comes. Every
// device reads the same hour from the same view, so that everyone plays each microgame at once;
// the conversions between steps and milliseconds are the
// simulation's own, never this app's.
import type { CambioView } from '@partydita/protocol';
import { MICROGAME, msOf, schedule, seedOf, tickOf, type MicrogameId, type Slot } from './sim';

/** Whether `id` is a microgame this app's simulation has. */
export function isMicrogame(id: string): id is MicrogameId {
	return Object.prototype.hasOwnProperty.call(MICROGAME, id);
}

/**
 * The block's slots, in order, from its first microgame's order on, in steps: null where its list
 * names a microgame this app doesn't have, whose length it can't know, so neither can it know when
 * the ones after it start.
 */
export function slotsOf(
	view: Pick<CambioView, 'list' | 'level' | 'speed'>,
): readonly Slot[] | null {
	const list: MicrogameId[] = [];
	for (const id of view.list) {
		if (!isMicrogame(id)) return null;
		list.push(id);
	}
	return schedule(list, view.level, view.speed);
}

/** What shows of the block at a moment. */
export type Moment =
	/** Before its first order, as its countdown. */
	| { readonly kind: 'before' }
	/** Microgame `i`'s order: its scene still, its verb and the finger that taps. */
	| { readonly kind: 'order'; readonly i: number }
	/** Microgame `i`'s play, at its step `tick` from its play's start. */
	| { readonly kind: 'play'; readonly i: number; readonly tick: number }
	/** Microgame `i`'s payoff: how it ended. */
	| { readonly kind: 'payoff'; readonly i: number }
	/** Past its last payoff, until the room moves on. */
	| { readonly kind: 'after' };

/** When microgame `slot`'s play starts, on the server's clock, as the simulation's `msOf` says. */
export function playStartOf(slot: Slot, startsAt: number): number {
	return startsAt + msOf(slot.play);
}

/** When microgame `slot`'s play ends, on the server's clock. */
export function playEndOf(slot: Slot, startsAt: number): number {
	return startsAt + msOf(slot.play + slot.ticks);
}

/**
 * The step of microgame `slot`'s play at `time` on the server's clock, counted from its play's
 * start: negative before it, and its length or more after it.
 */
export function tickAt(slot: Slot, startsAt: number, time: number): number {
	return tickOf(time - playStartOf(slot, startsAt));
}

/** What shows of the block whose slots are `slots`, started at `startsAt`, at `now`. */
export function momentAt(slots: readonly Slot[], startsAt: number, now: number): Moment {
	if (now < startsAt) return { kind: 'before' };
	for (const [i, slot] of slots.entries()) {
		if (now >= startsAt + msOf(slot.end)) continue;
		if (now < playStartOf(slot, startsAt)) return { kind: 'order', i };
		if (now < playEndOf(slot, startsAt)) {
			return { kind: 'play', i, tick: tickAt(slot, startsAt, now) };
		}
		return { kind: 'payoff', i };
	}
	return { kind: 'after' };
}

/**
 * Until when a block, whose slots are `slots`, started at `startsAt`, stays on screen as the next
 * one, starting at `next`, comes at `now`: the microgame it plays or ends then goes on to its
 * payoff's end, never past the next block's start, so that its result shows for the time the
 * schedule gives it. Null where it shows none, before or between its microgames.
 */
export function endsAt(
	slots: readonly Slot[],
	startsAt: number,
	next: number,
	now: number,
): number | null {
	const moment = momentAt(slots, startsAt, now);
	if (moment.kind !== 'play' && moment.kind !== 'payoff') return null;
	const slot = slots[moment.i];
	if (slot === undefined) return null;
	const until = Math.min(startsAt + msOf(slot.end), next);
	return until > now ? until : null;
}

/** Microgame `i`'s own seed in the view's block. */
export function seedAt(view: Pick<CambioView, 'seed' | 'block'>, i: number): number {
	return seedOf(view.seed, view.block, i);
}
