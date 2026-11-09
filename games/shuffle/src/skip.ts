// The host's skip as it goes to the room. The room refuses one that comes too soon after the wheel's
// spin, as a press while the wheel still turns, so that a double tap can't skip two games, and says
// when it may go again: once the API's guard (`SHUFFLE_SKIP_AFTER_MS`) has passed since the spin. So
// a skip refused as too soon goes once more, by itself, as the server's clock passes it, and the
// host's yes isn't lost; meanwhile it's still on its way. The second answer is the one the banner
// says, and there's no third.
import { readAt, type GameContext, type ServerClock, type Timers } from '@partydita/game-kit';
import { SHUFFLE_SKIP_AFTER_MS } from '@partydita/protocol';

/** What the room says of a skip that came too soon after the wheel's spin. */
const TOO_SOON = 'too_soon';

/**
 * How long past the guard the skip goes again, so that a clock a little off still finds it passed:
 * the production client's margin, the client's own, not the server's.
 */
export const SKIP_MARGIN_MS = 100;

/** When a skip refused as too soon after the wheel's spin at `spinAt` goes again, on the server's clock. */
export function skipAgainAt(spinAt: number): number {
	return spinAt + SHUFFLE_SKIP_AFTER_MS + SKIP_MARGIN_MS;
}

export interface SkipOptions {
	/** The server's clock, which the guard runs on. */
	readonly clock: ServerClock;
	readonly timers: Timers;
	/** When the wheel last spun, on the server's clock, as the screen has it now, or null. */
	readonly spunAt: () => number | null;
}

/** The room's actions, with a skip that came too soon going once more. */
export interface SkipOnceMore {
	readonly act: GameContext['act'];
	/**
	 * As the screen goes, nothing it sent goes again, whether it waits to or its first answer is still
	 * on its way: it settles with the room's first answer.
	 */
	stop(): void;
}

/**
 * The room's `act` as the banner's asks send through it: an action the room may refuse as too soon,
 * as the skip, goes once more where it does, as the server's clock passes the guard, and settles
 * with how that went. Every other action goes as it is.
 */
export function skipOnceMore(
	act: GameContext['act'],
	{ clock, timers, spunAt }: SkipOptions,
): SkipOnceMore {
	const waits = new Set<() => void>();
	// The screen went. Read after each answer and each wait, since one may come back after it went.
	let stopped = false;

	/** Settles as the server's clock reaches `at`: true, or false where the screen went first. */
	const until = (at: number): Promise<boolean> =>
		new Promise((resolve) => {
			const reached = (): boolean => (clock.now() ?? -Infinity) >= at;
			if (reached()) {
				resolve(true);
				return;
			}
			const done = (passed: boolean): void => {
				waits.delete(drop);
				stopReading();
				resolve(passed);
			};
			const drop = (): void => done(false);
			waits.add(drop);
			const stopReading = readAt(
				clock,
				at,
				() => {
					if (reached()) done(true);
				},
				timers,
			);
		});

	return {
		async act(action, options) {
			const first = await act(action, options);
			if (stopped || first.ok || first.why !== 'refused' || first.code !== TOO_SOON) return first;
			if (!(action.errors as readonly string[]).includes(TOO_SOON)) return first;
			const spinAt = spunAt();
			if (spinAt === null || !(await until(skipAgainAt(spinAt))) || stopped) return first;
			return act(action, options);
		},
		stop() {
			stopped = true;
			for (const drop of [...waits]) drop();
		},
	};
}
