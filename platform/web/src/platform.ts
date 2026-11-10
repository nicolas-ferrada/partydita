// The web platform, created from what the browser offers.
import {
	browserClipboard,
	identityStorage,
	preferenceStorage,
	UNAVAILABLE,
	type Platform,
} from '@partydita/core';
import { createWebInvite } from './invite';
import { obsOnAir } from './onAir';
import { createSignInRedirect } from './redirect';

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
		// A link opens in a new tab by itself.
		externalLinks: UNAVAILABLE,
		// None outside a secure context, as over plain http on a local network.
		clipboard: browserClipboard(() => window.navigator.clipboard),
		storage: preferenceStorage(() => window.localStorage),
		// A page has nothing to wait for before it runs, and nothing needs pause and return yet.
		lifecycle: UNAVAILABLE,
		// A reload asks for the page anew, and the newest page names the newest build's files.
		relaunch: { available: true, label: 'newVersion.reload', run: () => window.location.reload() },
		keyboard: UNAVAILABLE,
		thermal: UNAVAILABLE,
		// A browser has no call the players share.
		speaking: UNAVAILABLE,
		// Only OBS's browser source tells its page whether OBS is on air. Tests run without a window.
		onAir: obsOnAir(typeof window === 'undefined' ? undefined : window),
		purchases: UNAVAILABLE,
	};
}
