// The overdue nudge: a phase whose deadline passed long ago may have lost the room's timer, and
// `room.advance` asks the room to close it, which it does only if its own clock agrees.
import { OVERDUE_NUDGE, type RoomView } from '@partydita/protocol';
import type { Timers } from '../timers';

export interface OverdueNudgeOptions {
	readonly timers: Timers;
	/** A random number in [0, 1), as `Math.random`. */
	readonly random: () => number;
	/** The server's time now, or null while it isn't known. */
	readonly serverNow: () => number | null;
	/** Sends `room.advance`. */
	readonly advance: () => void;
}

export interface OverdueNudge {
	/** The room's view now, or undefined while the player isn't in the room. */
	follow(view: RoomView | undefined): void;
	/** The estimate of the server's clock changed. */
	clockChanged(): void;
}

/**
 * Once a phase's deadline is `OVERDUE_NUDGE.afterMs` past on the server's clock, and the phase is
 * still the same, sends `room.advance`, and again each `afterMs` while it stays, each wait with a
 * random part. A phase that moves on, as a new `step` says, starts it over. Until the first goes,
 * its wait is counted again whenever the clock's estimate changes.
 */
export function createOverdueNudge({
	timers,
	random,
	serverNow,
	advance,
}: OverdueNudgeOptions): OverdueNudge {
	const { afterMs, jitterMs } = OVERDUE_NUDGE;
	// The phase it follows, which only a new `step` or deadline changes.
	let phase: { readonly step: number; readonly deadline: number } | undefined;
	// How far past the deadline the phase's first nudge goes, until it does: drawn once, so that
	// counting it again on a corrected clock doesn't draw another random part.
	let first: number | undefined;
	let timer: number | undefined;

	const wait = (): number => afterMs + random() * jitterMs;

	const stop = (): void => {
		if (timer !== undefined) timers.clearTimeout(timer);
		timer = undefined;
	};

	const clear = (): void => {
		stop();
		phase = undefined;
		first = undefined;
	};

	const schedule = (ms: number): void => {
		timer = timers.setTimeout(
			() => {
				timer = undefined;
				first = undefined;
				schedule(wait());
				advance();
			},
			Math.max(0, ms),
		);
	};

	/** Waits for the phase's first nudge on the clock as it's estimated now. */
	const scheduleFirst = (): void => {
		if (phase === undefined || first === undefined) return;
		const now = serverNow();
		if (now === null) return;
		stop();
		schedule(phase.deadline + first - now);
	};

	return {
		follow(view) {
			const deadline = view?.game?.deadline ?? null;
			if (view === undefined || deadline === null) return clear();
			if (phase?.step === view.step && phase.deadline === deadline) return;
			clear();
			phase = { step: view.step, deadline };
			first = wait();
			scheduleFirst();
		},
		clockChanged: scheduleFirst,
	};
}
