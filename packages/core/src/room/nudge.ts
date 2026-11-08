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
}

/**
 * Once a phase's deadline is `OVERDUE_NUDGE.afterMs` past on the server's clock, and the phase is
 * still the same, sends `room.advance`, and again each `afterMs` while it stays, each wait with a
 * random part. A phase that moves on, as a new `step` says, starts it over.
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
	let timer: number | undefined;

	const wait = (): number => afterMs + random() * jitterMs;

	const clear = (): void => {
		if (timer !== undefined) timers.clearTimeout(timer);
		timer = undefined;
		phase = undefined;
	};

	const schedule = (ms: number): void => {
		timer = timers.setTimeout(
			() => {
				timer = undefined;
				schedule(wait());
				advance();
			},
			Math.max(0, ms),
		);
	};

	return {
		follow(view) {
			const deadline = view?.game?.deadline ?? null;
			if (view === undefined || deadline === null) return clear();
			if (phase?.step === view.step && phase.deadline === deadline) return;
			clear();
			const now = serverNow();
			if (now === null) return;
			phase = { step: view.step, deadline };
			schedule(deadline + wait() - now);
		},
	};
}
