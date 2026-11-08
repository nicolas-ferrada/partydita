// Keeps a room's socket checked: a heartbeat on the server's schedule, and a socket that doesn't
// answer one in time is dead.
import { HEARTBEAT_ANSWER_MS, HEARTBEAT_INTERVAL_MS } from '@partydita/protocol';
import type { Timers } from '../timers';

/**
 * A wait whose timer fires this late or later ran while the device or the page slept: an answer
 * that came meanwhile may still be waiting to be read. Browsers hold a background page's timers to
 * about one a second, so a timer less late than this is on time.
 */
export const LATE_TIMER_MS = 2_000;

export interface HeartbeatOptions {
	readonly timers: Timers;
	/** A clock in milliseconds that never goes back, such as `performance.now()`. */
	readonly now: () => number;
	/** Sends a heartbeat on the socket. */
	readonly beat: () => void;
	/** Nothing answered in time: the socket is dead. The heartbeat has stopped. */
	readonly dead: () => void;
}

export interface Heartbeat {
	/** Beats on the schedule from now on, for a socket that just came into the room. */
	start(): void;
	/** A message came on the socket: `own` when it's the heartbeat's own answer, an `hb_ack`. */
	heard(own: boolean): void;
	/**
	 * Beats now and waits for an answer, unless it's waiting for one already. With `ownAnswer`, only
	 * the heartbeat's own answer counts, as after an action that timed out: others' news can keep
	 * coming while this socket's uploads are stuck.
	 */
	check(ownAnswer?: boolean): void;
	stop(): void;
}

interface Wait {
	readonly timer: number;
	/** When the answer was due, on `now`'s clock. */
	readonly due: number;
	ownAnswer: boolean;
	/** This wait is the one more beat after a wait whose timer fired late. */
	readonly again: boolean;
}

/**
 * A heartbeat every `HEARTBEAT_INTERVAL_MS`, whose answer may take `HEARTBEAT_ANSWER_MS`: after
 * one, any message counts as the answer. A wait whose timer fired late beats once more before
 * deciding, since the device may have slept through it.
 */
export function createHeartbeat({ timers, now, beat, dead }: HeartbeatOptions): Heartbeat {
	let next: number | undefined;
	let wait: Wait | undefined;

	const clearNext = (): void => {
		if (next !== undefined) timers.clearTimeout(next);
		next = undefined;
	};

	const clearWait = (): void => {
		if (wait !== undefined) timers.clearTimeout(wait.timer);
		wait = undefined;
	};

	const stop = (): void => {
		clearNext();
		clearWait();
	};

	const schedule = (): void => {
		clearNext();
		next = timers.setTimeout(() => {
			next = undefined;
			schedule();
			if (wait === undefined) send(false, false);
		}, HEARTBEAT_INTERVAL_MS);
	};

	const over = (): void => {
		const ended = wait;
		if (ended === undefined) return;
		wait = undefined;
		if (!ended.again && now() - ended.due >= LATE_TIMER_MS) {
			send(ended.ownAnswer, true);
			return;
		}
		stop();
		dead();
	};

	function send(ownAnswer: boolean, again: boolean): void {
		clearWait();
		// The wait first, so that an answer read while the beat goes out finds it.
		wait = {
			timer: timers.setTimeout(over, HEARTBEAT_ANSWER_MS),
			due: now() + HEARTBEAT_ANSWER_MS,
			ownAnswer,
			again,
		};
		beat();
	}

	return {
		start() {
			stop();
			schedule();
		},
		heard(own) {
			if (wait === undefined || (wait.ownAnswer && !own)) return;
			clearWait();
		},
		check(ownAnswer = false) {
			if (wait !== undefined) {
				if (ownAnswer) wait.ownAnswer = true;
				return;
			}
			schedule();
			send(ownAnswer, false);
		},
		stop,
	};
}
