// The key of the player's OBS link, which the camera's sheet asks for as it opens, naming the room
// the player is in. Until it comes, its place says it's loading. A failure says why there, with "Try
// again" where that can work, and maintenance shows its screen. An account that no longer exists is
// logged out on this device. Nothing is asked again by itself, and nothing once the sheet closed.
import { describeFailure, type Failure, type Session } from '@partydita/core';
import { getObsKey, OBS_KEY_ERROR_CODES } from '@partydita/protocol';
import type { Step } from './maintenance';

/** Where the key stands, as the sheet shows it: a snapshot, replaced whole by the next. */
export type ObsKeyPlace =
	/** On its way. */
	| { readonly kind: 'loading' }
	/** The key the server answered, which the link is built with. */
	| { readonly kind: 'ready'; readonly key: string }
	/** Why it failed, and whether "Try again" can work. */
	| { readonly kind: 'failed'; readonly note: Extract<Failure, { kind: 'note' }> };

export interface ObsKey {
	/** A store's subscribe: calls `run` with the place now and on every change. */
	subscribe(run: (place: ObsKeyPlace) => void): () => void;
	readonly place: ObsKeyPlace;
	/** "Try again", after a failure: asks for the key once more. */
	retry(): void;
	/** The sheet closed: an answer still on its way changes nothing, and nothing is asked again. */
	stop(): void;
}

export interface ObsKeyOptions {
	/** Sends the call with the player's session, and logs out on this device. */
	readonly session: Pick<Session, 'send' | 'logOut'>;
	/** The id of the room the player is in now, if any, read as the key is asked for. */
	readonly room: () => string | undefined;
	/** The call met the server's maintenance: its screen's "Try again" runs `step` again. */
	readonly onMaintenance: (step: Step) => void;
}

const LOADING = { kind: 'loading' } as const;

export function createObsKey({ session, room, onMaintenance }: ObsKeyOptions): ObsKey {
	let place: ObsKeyPlace = LOADING;
	let asking = false;
	let stopped = false;
	const runs = new Set<(place: ObsKeyPlace) => void>();

	const set = (next: ObsKeyPlace): void => {
		place = next;
		for (const run of [...runs]) run(place);
	};

	const ask = async (): Promise<void> => {
		if (stopped || asking) return;
		asking = true;
		if (place.kind !== 'loading') set(LOADING);
		try {
			const here = room();
			const { key } = await session.send(getObsKey(here === undefined ? {} : { room: here }));
			if (!stopped) set({ kind: 'ready', key });
		} catch (error) {
			if (stopped) return;
			const failure = describeFailure(error, OBS_KEY_ERROR_CODES);
			// The only code of its own a request without a reset meets: the account no longer exists,
			// as when its session is revoked, which the screens close for.
			if (failure.kind === 'own') session.logOut();
			else if (failure.kind === 'maintenance') onMaintenance(ask);
			else set({ kind: 'failed', note: failure });
		} finally {
			asking = false;
		}
	};

	void ask();

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: ObsKeyPlace): void => run(value);
			runs.add(entry);
			entry(place);
			return () => {
				runs.delete(entry);
			};
		},
		get place() {
			return place;
		},
		retry() {
			if (place.kind === 'failed') void ask();
		},
		stop() {
			stopped = true;
		},
	};
}
