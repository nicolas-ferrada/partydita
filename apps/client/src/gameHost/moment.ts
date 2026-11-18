// The end-of-round moment a game asks for, as the host plays it over the game's screen: the strip
// grows to the whole screen while the plaza's camera moves in on whom it's about, holds there with
// the words over it, and shrinks back; or, where the strip can't grow, the words as a card. Its
// stunts play on the strip meanwhile, in its time, but for what goes on after it, as a launch's run
// back, by the phase's end. It fits in what's left of the phase, ends at once when skipped, its
// stunts with it, and only one plays at a time.
import type { Timers } from '@partydita/core';
import type { Readable, StripMoment } from '@partydita/game-kit';
import type { Plaza } from '@partydita/plaza';
import { MOVE_MS } from '../move';
import { createStore } from './store';

/** How long the moment holds on whom the camera moved in on, at most, in milliseconds. */
const HOLD_MS = 2_800;
/** How long the card shows, at most, where the strip doesn't grow. */
const CARD_MS = 3_000;
/**
 * How long before the phase's end the moment is over by: the server's clock is an estimate, and a
 * timer may fire late, so that it never runs into the phase that follows.
 */
export const MARGIN_MS = 500;
/** The least the words show for: with less of the phase left, the moment doesn't play. */
export const SHORTEST_MS = 1_200;

/**
 * How a moment plays: the strip grown, holding `hold` milliseconds between growing and shrinking
 * back, or the words as a card for `show` milliseconds.
 */
export type MomentPlan =
	{ readonly grow: true; readonly hold: number } | { readonly grow: false; readonly show: number };

/**
 * How a moment plays with `left` milliseconds of its phase left, or null with no end to it, and
 * whether the strip may grow for it: it shows, and the player didn't ask for less motion. Too little
 * left to grow and shrink back shows the card; too little for the card, nothing.
 */
export function planMoment(left: number | null, grow: boolean): MomentPlan | null {
	const room = left === null ? Number.POSITIVE_INFINITY : left - MARGIN_MS;
	if (grow) {
		const hold = Math.min(HOLD_MS, room - 2 * MOVE_MS);
		if (hold >= SHORTEST_MS) return { grow: true, hold };
	}
	const show = Math.min(CARD_MS, room);
	return show >= SHORTEST_MS ? { grow: false, show } : null;
}

/** A moment as the screen draws it. */
export interface MomentShown {
	/** Whether the strip grows to the whole screen for it, or the words show as a card. */
	readonly grow: boolean;
	readonly title: string;
	readonly detail: string;
}

/** What moves the camera in for a moment: the plaza, while the strip shows. */
export type CloseUp = Pick<Plaza, 'closeUp'>;

/** What plays a moment's stunts: the plaza, while the strip shows. */
export type MomentStunts = Pick<Plaza, 'stunt'>;

export interface MomentPlayer extends Readable<MomentShown | null> {
	/**
	 * Plays `moment` with `left` milliseconds of its phase left, or null with no end to it, in place
	 * of any that plays. With `closeUp`, the strip grows and it moves the camera in, and back as the
	 * strip shrinks; without it, the words show as a card. With `stunts`, its stunts play, what it
	 * shows of them for no longer than it grows and holds, or than its card shows, and what goes on
	 * after it by the phase's end, with its margin. Ended early, its stunts end with it; over in its
	 * time, they finish, unless `endStunts` ends them first. Settles as it gives the screen back: as
	 * the strip starts to shrink back, as the card goes, or at once when it doesn't play.
	 */
	play(
		moment: StripMoment,
		left: number | null,
		closeUp: CloseUp | null,
		stunts?: MomentStunts | null,
	): Promise<void>;
	/** Ends the moment that plays, at once, and says whether one did. */
	end(): boolean;
	/** Ends, at once, the stunts of a moment over in its time that still play: for the next phase. */
	endStunts(): void;
}

export function createMomentPlayer(timers: Timers): MomentPlayer {
	const shown = createStore<MomentShown | null>(null);
	let playing: { readonly timer: number; readonly done: (early: boolean) => void } | undefined;
	// What ends the stunts of the moment over last, which may still play.
	let lingering: readonly (() => void)[] = [];

	const endStunts = (): void => {
		const stops = lingering;
		lingering = [];
		for (const stop of stops) stop();
	};

	/** Ends the moment that plays, its stunts with it unless it's over in its time. */
	const finish = (early: boolean): boolean => {
		const was = playing;
		if (!was) return false;
		playing = undefined;
		timers.clearTimeout(was.timer);
		shown.set(null);
		was.done(early);
		return true;
	};
	const end = (): boolean => finish(true);

	return {
		subscribe: shown.subscribe,
		get state() {
			return shown.state;
		},
		play(moment, left, closeUp, stunts = null) {
			end();
			const plan = planMoment(left, closeUp !== null);
			if (!plan) return Promise.resolve();
			const { focus, title, detail } = moment;
			const lasts = plan.grow ? MOVE_MS + plan.hold : plan.show;
			return new Promise((resolve) => {
				const camera = plan.grow ? closeUp : null;
				camera?.closeUp(focus);
				// What goes on after it, by the phase's end, with its margin.
				const until = left === null ? undefined : (left - MARGIN_MS) / 1000;
				const stopStunts = (moment.stunts ?? []).map((stunt) =>
					stunts ? stunts.stunt(stunt, lasts / 1000, until) : () => {},
				);
				playing = {
					timer: timers.setTimeout(() => finish(false), lasts),
					done: (early) => {
						camera?.closeUp(null);
						if (early) for (const stop of stopStunts) stop();
						else lingering = [...lingering, ...stopStunts];
						resolve();
					},
				};
				shown.set({ grow: plan.grow, title, detail });
			});
		},
		end,
		endStunts,
	};
}
