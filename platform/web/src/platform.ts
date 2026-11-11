// The web platform, created from what the browser offers.
import { identityStorage, preferenceStorage, UNAVAILABLE, type Platform } from '@partydita/core';
import { createWebClipboard } from './copy';
import { createWebImageShare } from './imageShare';
import { createWebInvite } from './invite';
import { createSignInRedirect } from './redirect';
import { createWebTextShare } from './textShare';

export function createWebPlatform(): Platform {
	return {
		id: 'web',
		name: 'platform.web',
		// A browser has no account to report a locale for: the app reads the browser's languages
		// on every platform anyway.
		locale: undefined,
		// A browser doesn't say whether it runs on a phone.
		device: undefined,
		roomPlatform: 'web',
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
		invite: { available: true, ...createWebInvite(() => window.navigator) },
		clipboard: { available: true, ...createWebClipboard(() => window) },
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
		keyboard: UNAVAILABLE,
		thermal: UNAVAILABLE,
		// A browser has no call the players share.
		speaking: UNAVAILABLE,
		purchases: UNAVAILABLE,
	};
}
