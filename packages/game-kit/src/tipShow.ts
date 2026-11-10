// When a first-time tip shows and goes, as the production client's: it comes out the first time its
// moment comes while the player hasn't done what it's about, if the device never showed it, and once
// on its screen. It goes as the player does it, after its time where it has one, or with a tap on
// it, and then only fades: its room stays until its moment passes, so that nothing moves under the
// player's finger while they act. With no time, it stays while its moment lasts, as a guide the
// player keeps in sight while they act. On a stream page, none shows, nor counts as seen.
import type { Timers } from '@partydita/core';

/** How the tip shows: whether it takes its room in the column, and whether it can be read. */
export interface TipLook {
	readonly room: boolean;
	readonly visible: boolean;
}

export interface TipShow {
	/** Its moment and whether the player did it, as they change. */
	see(now: { readonly when: boolean; readonly done: boolean }): void;
	/** A tap on it: it fades. */
	fade(): void;
	/** It goes with its screen: its time stops. */
	stop(): void;
}

export interface TipShowOptions {
	/** How long it stays once it shows, in milliseconds, or undefined: while its moment lasts. */
	readonly hold: () => number | undefined;
	/** Whether it shows at all: once on this device. Asked once, as its moment first comes. */
	readonly take: () => boolean;
	readonly timers: Timers;
	/** How it shows now, on every change. */
	readonly show: (look: TipLook) => void;
	/**
	 * Whether its screen is a stream page, where it never shows, nor is taken, so that the device
	 * never counts it as seen for a tip the player never saw. Never, where left out.
	 */
	readonly onStream?: () => boolean;
}

const HIDDEN: TipLook = { room: false, visible: false };

export function createTipShow({
	hold,
	take,
	timers,
	show,
	onStream = () => false,
}: TipShowOptions): TipShow {
	let taken = false;
	let look = HIDDEN;
	let timer: number | undefined;

	const set = (next: TipLook): void => {
		look = next;
		show(next);
	};

	const stop = (): void => {
		if (timer !== undefined) timers.clearTimeout(timer);
		timer = undefined;
	};

	const fade = (): void => {
		stop();
		if (look.visible) set({ room: look.room, visible: false });
	};

	return {
		see(now) {
			// On a stream page, its moment never comes.
			const when = now.when && !onStream();
			const { done } = now;
			if (look.room && !when) {
				stop();
				set(HIDDEN);
				return;
			}
			if (look.visible && done) {
				fade();
				return;
			}
			if (taken || !when || done) return;
			taken = true;
			if (!take()) return;
			set({ room: true, visible: true });
			const ms = hold();
			if (ms !== undefined) timer = timers.setTimeout(fade, ms);
		},
		fade,
		stop,
	};
}
