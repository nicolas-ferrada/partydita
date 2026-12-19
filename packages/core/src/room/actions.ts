// A room connection's actions: each sent with its id, settled by the first answer that carries it,
// and failed when none comes in time or the socket goes first.
import {
	ACTION_TIMEOUT_MS,
	actMessage,
	type AckMessage,
	type Action,
	type ActMessage,
	type BlobMessage,
	type FxMessage,
	type ServerMessage,
	type StateMessage,
} from '@partydita/protocol';
import type { Timers } from '../timers';

export interface ActOptions {
	/** The `step` of the view the player acted on (`view.step`), for an action on a phase. */
	readonly atStep?: number;
}

/** How an action went. */
export type ActionOutcome =
	/**
	 * Done: the `state` or `fx` that shows what it did, an `ack` when there's nothing to show, or
	 * the `blob` it asked for.
	 */
	| { readonly ok: true; readonly answer: StateMessage | FxMessage | AckMessage | BlobMessage }
	/**
	 * Refused with a code: one of the action's `errors` or `ACTION_ERROR_CODES`, or one this app
	 * doesn't know. The room changed nothing, and trying again is a new action.
	 */
	| { readonly ok: false; readonly why: 'refused'; readonly code: string }
	/**
	 * No answer: none came in time, and the socket is being checked (`timed_out`), or there was no
	 * socket in the room to send it on, or it dropped first (`offline`). The room may have done it
	 * or not: `retry` sends it again with the same id, which the room never does twice.
	 */
	| {
			readonly ok: false;
			readonly why: 'timed_out' | 'offline';
			readonly retry: () => Promise<ActionOutcome>;
	  };

export interface ActionsOptions {
	readonly timers: Timers;
	/** Makes each action's id. */
	readonly newCid: () => string;
	/** Sends an action on the socket, and says whether it could: only on a socket in the room. */
	readonly send: (message: ActMessage) => boolean;
	/** An action got no answer in time: check the socket. */
	readonly timedOut: () => void;
}

export interface Actions {
	/** Sends an action, and settles with how it went. It never rejects. */
	act(action: Action<string>, options?: ActOptions): Promise<ActionOutcome>;
	/** A message came on the socket: it settles the action whose id it carries, if it answers one. */
	heard(message: ServerMessage): void;
	/** The socket is gone: every action still waiting fails as `offline`. */
	drop(): void;
}

interface Pending {
	readonly outcome: Promise<ActionOutcome>;
	readonly settle: (outcome: ActionOutcome) => void;
	readonly retry: () => Promise<ActionOutcome>;
	readonly timer: number;
}

/**
 * Each action waits for the first `err`, `state`, `fx` or `blob` with its id, or `ack`, for at most
 * `ACTION_TIMEOUT_MS`. What comes with its id after that, as a `state` behind its `err`, is
 * ignored.
 */
export function createActions({ timers, newCid, send, timedOut }: ActionsOptions): Actions {
	const pending = new Map<string, Pending>();

	const settle = (cid: string, outcome: ActionOutcome): void => {
		const waiting = pending.get(cid);
		if (waiting === undefined) return;
		pending.delete(cid);
		timers.clearTimeout(waiting.timer);
		waiting.settle(outcome);
	};

	const go = (cid: string, message: ActMessage): Promise<ActionOutcome> => {
		// A retry while the same action still waits shares its wait, and sends nothing more.
		const waiting = pending.get(cid);
		if (waiting !== undefined) return waiting.outcome;
		const retry = (): Promise<ActionOutcome> => go(cid, message);
		let resolve!: (outcome: ActionOutcome) => void;
		const outcome = new Promise<ActionOutcome>((done) => {
			resolve = done;
		});
		// The wait first, so that an answer read while the action goes out finds it.
		pending.set(cid, {
			outcome,
			settle: resolve,
			retry,
			timer: timers.setTimeout(() => {
				settle(cid, { ok: false, why: 'timed_out', retry });
				timedOut();
			}, ACTION_TIMEOUT_MS),
		});
		if (!send(message)) settle(cid, { ok: false, why: 'offline', retry });
		return outcome;
	};

	return {
		act(action, options = {}) {
			const cid = newCid();
			return go(cid, actMessage(action, cid, options.atStep));
		},
		heard(message) {
			switch (message.t) {
				case 'err':
					if (message.cid !== undefined) {
						settle(message.cid, { ok: false, why: 'refused', code: message.code });
					}
					return;
				case 'state':
				case 'fx':
					if (message.cid !== null) settle(message.cid, { ok: true, answer: message });
					return;
				case 'ack':
					settle(message.cid, { ok: true, answer: message });
					return;
				case 'blob':
					if (message.cid !== undefined) settle(message.cid, { ok: true, answer: message });
					return;
			}
		},
		drop() {
			for (const [cid, waiting] of [...pending]) {
				settle(cid, { ok: false, why: 'offline', retry: waiting.retry });
			}
		},
	};
}
