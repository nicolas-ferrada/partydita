// One opening of "Your profile" asking for the player's own profile: as it opens, again as the
// account screen over it closes, and on "Try again", one request at a time, a request asked for
// meanwhile going once the one on its way answers; what it shows, as a store, keeping what showed
// while it asks again; and whether a request is on its way, told to the frame it opens in. The frame
// outlives it, so nothing of it is read back: an opening keeps its own. Once it closes, nothing it
// asked for writes anything, and the maintenance screen's "Try again" asks nothing for it: the next
// opening asks for its own.
import type { Failure } from '@partydita/core';
import type { MyProfile } from '@partydita/protocol';
import { createStore, type Store } from '../gameHost/store';
import type { Step } from '../maintenance';
import type { ProfileLoaded } from './myProfile';

/** What an opening shows: the profile and when it came, once there, and why the last ask failed. */
export interface ProfileShown {
	readonly profile: MyProfile | undefined;
	/** When the profile came, in milliseconds since the epoch, which tells today's games apart. */
	readonly at: number;
	readonly failure: Extract<Failure, { kind: 'note' }> | undefined;
}

export interface ProfileLoadOptions {
	/** Asks for the profile once. */
	readonly load: () => Promise<ProfileLoaded>;
	/** The time now, in milliseconds since the epoch. */
	readonly now: () => number;
	/** Whether a request is on its way, for the frame to tell screen readers. */
	readonly onLoading: (loading: boolean) => void;
	/** An ask met the server's maintenance: its screen's "Try again" runs `step` again. */
	readonly onMaintenance: (step: Step) => void;
}

export interface ProfileLoad extends Pick<Store<ProfileShown>, 'subscribe' | 'state'> {
	/** Asks for the profile, or once more after the request on its way answers. */
	load(): Promise<void>;
	/** The opening closed: nothing it asked for shows any more, and it asks for nothing. */
	stop(): void;
}

const NOTHING: ProfileShown = { profile: undefined, at: 0, failure: undefined };

export function createProfileLoad({
	load,
	now,
	onLoading,
	onMaintenance,
}: ProfileLoadOptions): ProfileLoad {
	const shown = createStore<ProfileShown>(NOTHING);
	let loading = false;
	// Asked for again while a request is on its way.
	let again = false;
	let stopped = false;

	const ask = async (): Promise<void> => {
		if (stopped) return;
		if (loading) {
			again = true;
			return;
		}
		loading = true;
		onLoading(true);
		shown.set({ ...shown.state, failure: undefined });
		const loaded = await load();
		if (stopped) return;
		loading = false;
		onLoading(false);
		if (loaded.kind === 'loaded') {
			shown.set({ profile: loaded.profile, at: now(), failure: undefined });
		} else if (loaded.kind === 'maintenance') onMaintenance(ask);
		else if (loaded.kind === 'note') shown.set({ ...shown.state, failure: loaded });
		// Signed out: the screen closes.
		if (again) {
			again = false;
			void ask();
		}
	};

	return {
		subscribe: shown.subscribe,
		get state() {
			return shown.state;
		},
		load: ask,
		stop() {
			if (stopped) return;
			stopped = true;
			if (loading) onLoading(false);
		},
	};
}
