// Whether the platform couldn't get ready for the app, as a Discord Activity whose handshake never
// came: once its lifecycle says so, the app's error covers everything, with the platform's way out.
import type { Capability, Lifecycle } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { createStore } from './gameHost/store';

/** For as long as the page lives: false until the platform's lifecycle fails to get ready. */
export function followPlatformFailure(lifecycle: Capability<Lifecycle>): Readable<boolean> {
	const failed = createStore(false);
	// A platform with nothing to get ready for never fails to.
	if (lifecycle.available) lifecycle.ready().catch(() => failed.set(true));
	return {
		subscribe: failed.subscribe,
		get state() {
			return failed.state;
		},
	};
}
