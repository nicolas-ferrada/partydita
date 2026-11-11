// Whether the entry says the account was deleted: from the deletion, once the device has forgotten
// the session, until a player is in again, so that only the entry that follows it says so.
import type { Session } from '@partydita/core';

export interface DeletedNotice {
	/** A store's subscribe: calls `run` with whether it shows, now and whenever it changes. */
	subscribe(run: (shown: boolean) => void): () => void;
	readonly shown: boolean;
	/** The account was deleted, and the device forgot its session. */
	deleted(): void;
}

export function createDeletedNotice(session: Pick<Session, 'subscribe'>): DeletedNotice {
	let shown = false;
	const runs = new Set<(shown: boolean) => void>();
	const set = (next: boolean): void => {
		if (next === shown) return;
		shown = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(shown);
	};
	session.subscribe((player) => {
		if (player !== null) set(false);
	});
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(shown);
			return () => {
				runs.delete(entry);
			};
		},
		get shown() {
			return shown;
		},
		deleted: () => set(true),
	};
}
