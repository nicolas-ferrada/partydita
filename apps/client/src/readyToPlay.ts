// Whether the player may get into a room now: they're signed in, their session counts, and it
// carries the current terms, with nothing left to ask them first.
import type { Session } from '@partydita/core';
import type { ActivitySignIn } from './activitySignIn';
import type { WebSignIn } from './webSignIn';

export interface ReadyToPlay {
	/** A store's subscribe: calls `run` with whether the player may play now and on every change. */
	subscribe(run: (ready: boolean) => void): () => void;
	readonly state: boolean;
}

export interface ReadyToPlayOptions {
	readonly session: Pick<Session, 'subscribe' | 'state'>;
	/** Where the platform signs the player in by itself, that sign-in. */
	readonly signIn: Pick<ActivitySignIn, 'subscribe' | 'state'> | undefined;
	/** Where a provider's sign-in takes the whole page there and back, that sign-in. */
	readonly webSignIn: Pick<WebSignIn, 'subscribe' | 'state'> | undefined;
}

/**
 * Follows the session and the sign-ins for as long as the page lives. The player may play once
 * signed in with the current terms: where the platform signs them in by itself, once that sign-in
 * has them in, as the server said their session is alive; and never while a provider's sign-in
 * that came back is still picking up its session, or waits on "Before you play", whose answer
 * may bring another account.
 */
export function createReadyToPlay({ session, signIn, webSignIn }: ReadyToPlayOptions): ReadyToPlay {
	const now = (): boolean => {
		const player = session.state;
		if (player === null || !player.consent) return false;
		if (signIn !== undefined && signIn.state.kind !== 'in') return false;
		const back = webSignIn?.state.kind;
		return back !== 'signingIn' && back !== 'terms';
	};

	let state = now();
	const runs = new Set<(ready: boolean) => void>();
	const update = (): void => {
		const next = now();
		if (next === state) return;
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};
	session.subscribe(update);
	signIn?.subscribe(update);
	webSignIn?.subscribe(update);

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
	};
}
