// Where the web page runs, as a room is told: in the Google Play app, a Trusted Web Activity that
// opens the site in Chrome, or in a browser.
import type { Capability, PreferenceStorage } from '@partydita/core';
import type { RoomPlatform } from '@partydita/protocol';

/** The Android apps that open the site: the store's, and the test build's. */
export const PLAY_APP_PACKAGES: readonly string[] = ['com.partydita.app', 'com.partydita.app.dev'];

// Chrome gives a page that a Trusted Web Activity opened the app's package as its referrer, as
// `android-app://<package>/`.
const ANDROID_APP = /^android-app:\/\/([^/?#]+)/;

// The tab's mark that the Play app opened it: the referrer comes only with the launch, and a
// sign-in, which takes the whole page there and back, or a reload loses it.
const OPENED_BY_PLAY_APP = 'openedByPlayApp';

/** Whether `referrer` is one of the Play app's launches. */
export function isPlayAppReferrer(referrer: string): boolean {
	const app = ANDROID_APP.exec(referrer)?.[1];
	return app !== undefined && PLAY_APP_PACKAGES.includes(app);
}

/**
 * Where the page runs, from its referrer as it starts, `undefined` where it can't be read, and the
 * tab's `session` storage, which keeps the Play app's mark for the tab's later pages.
 */
export function webRoomPlatform(
	referrer: string | undefined,
	session: Capability<PreferenceStorage>,
): RoomPlatform {
	if (referrer !== undefined && isPlayAppReferrer(referrer)) {
		if (session.available) session.set(OPENED_BY_PLAY_APP, '1');
		return 'android';
	}
	return session.available && session.get(OPENED_BY_PLAY_APP) === '1' ? 'android' : 'web';
}
