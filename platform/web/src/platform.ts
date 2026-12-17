// The web platform, created from what the browser offers.
import { identityStorage, preferenceStorage, UNAVAILABLE, type Platform } from '@partydita/core';
import { FROM_PARAM, linkSource } from '@partydita/protocol';
import { createWebClipboard } from './copy';
import { createWebImageShare } from './imageShare';
import { createWebInvite } from './invite';
import { webRoomPlatform } from './playApp';
import { createSignInRedirect } from './redirect';
import { createWebTextShare } from './textShare';

/** The page's referrer, or undefined where there's no page, as in tests. */
const pageReferrer = (): string | undefined =>
	typeof document === 'undefined' ? undefined : document.referrer;

/** The web platform, for a page whose query was `query` as it started: none in tests. */
export function createWebPlatform(query: URLSearchParams = new URLSearchParams()): Platform {
	const clipboard = createWebClipboard(() => window);
	return {
		id: 'web',
		name: 'platform.web',
		// A browser has no account to report a locale for: the app reads the browser's languages
		// on every platform anyway.
		locale: undefined,
		// A browser doesn't say whether it runs on a phone.
		device: undefined,
		// A browser runs in no Activity, and so in no server's channel.
		activityChannel: undefined,
		// `android` where the Google Play app opened the page, for the whole tab: only what a room is
		// told changes, and the page behaves as in any browser.
		roomPlatform: webRoomPlatform(
			pageReferrer(),
			preferenceStorage(() => window.sessionStorage),
		),
		// The address's `?from=`, in a browser and in the Google Play app alike, which opens the site.
		// Read from the query as the page started, before anything takes parameters out of the
		// address, and kept in memory only: a provider's sign-in, which comes back to an address of
		// its own, doesn't bring it back.
		linkSource: linkSource(query.get(FROM_PARAM)),
		hardwareAccelerationHelp: 'help.hardwareAcceleration.web',
		// A player with no session signs in on the entry: as a guest, or with Discord or Google,
		// whose sign-ins take the whole page there and back. A browser has no account of its own to
		// sign them in with.
		identity: {
			available: true,
			...identityStorage(() => window.localStorage),
			entry: { available: true },
			signIn: UNAVAILABLE,
			redirect: { available: true, ...createSignInRedirect(() => window) },
		},
		// A browser runs in no Activity.
		activityRoom: UNAVAILABLE,
		activityPeople: UNAVAILABLE,
		// The share sheet or the clipboard sends the room's link, which the player may copy alone too.
		invite: { available: true, ...createWebInvite(() => window.navigator, clipboard) },
		clipboard: { available: true, ...clipboard },
		// The share sheet, where the browser has one. Where it hasn't, the caller offers copying.
		textShare: createWebTextShare(() => window.navigator),
		// The share sheet where it takes image files, and otherwise a download.
		imageShare: createWebImageShare(() => window),
		// A link opens in a new tab by itself.
		externalLinks: UNAVAILABLE,
		storage: preferenceStorage(() => window.localStorage),
		// A page has nothing to wait for before it runs, and nothing needs pause and return yet.
		lifecycle: UNAVAILABLE,
		// A reload asks for the page anew, and the newest page names the newest build's files. The
		// address carries the room the player is in, so the reload comes back to it.
		relaunch: {
			available: true,
			label: 'newVersion.reload',
			missingGame: 'newVersion.missingGame',
			run: () => window.location.reload(),
		},
		// A page can't close the tab the player opened.
		close: UNAVAILABLE,
		keyboard: UNAVAILABLE,
		thermal: UNAVAILABLE,
		// A browser has no call the players share.
		speaking: UNAVAILABLE,
		purchases: UNAVAILABLE,
	};
}
