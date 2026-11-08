// The Platform interface: what each platform offers the app, each capability present or unavailable.
import type { Capability, Unavailable } from './capability';
import type { MessageKey } from './i18n/messages';
import type { Translate } from './i18n/translate';
import type { Identity } from './identity';
import type { Thermal } from './thermal';

/** The kind of device, as a platform that knows it reports it. */
export type Device = 'desktop' | 'mobile';

/** Preferences saved on the device. Nothing else is kept there. */
export interface PreferenceStorage {
	/** The saved value, or undefined when there's none or the device can't read it now. */
	get(key: string): string | undefined;
	/** Saves a value, and says whether it could: a full or blocked storage doesn't throw. */
	set(key: string, value: string): boolean;
}

export interface Lifecycle {
	/**
	 * Settles once the platform is ready for the app, or rejects if it can't get there. It's the
	 * same promise on every call, and it may never settle: nothing on screen waits for it.
	 */
	ready(): Promise<void>;
}

/** Opening a page outside the app, in the player's browser. */
export interface ExternalLinks {
	/** Opens an absolute URL outside the app. */
	open(url: string): void;
}

/** How the player leaves this version of the app for a newer one that's out. */
export interface Relaunch {
	/** What the button that does it says, such as reloading or closing the app. */
	readonly label: MessageKey;
	/**
	 * Leaves this version: reloads the app, or closes it with a message asking the player to open it
	 * again, in the language that `t` translates to.
	 */
	run(t: Translate): void;
}

/**
 * What the platform the app runs on offers. Code asks whether a capability is available, never
 * which platform this is.
 */
export interface Platform {
	/** Names the platform in diagnostics. Nothing branches on it. */
	readonly id: string;
	/** The platform's name as players know it, to say where the app runs. */
	readonly name: MessageKey;
	/** The player's preferred locale (a BCP 47 tag), when the platform reports one. */
	readonly locale: string | undefined;
	/** The kind of device, when the platform reports it. */
	readonly device: Device | undefined;
	/** How to turn hardware acceleration on wherever the player is. */
	readonly hardwareAccelerationHelp: MessageKey;

	/**
	 * The session token for the server, kept on the device apart from the preferences, whether a
	 * player with no session signs in on an entry or the platform signs them in by itself, and
	 * whether a provider's sign-in takes the whole page there and back.
	 */
	readonly identity: Capability<Identity>;
	readonly invite: Unavailable;
	/**
	 * Opening a page outside the app, such as the terms, where a link from the page can't, as from
	 * Discord's Activity frame. Unavailable where a link opens in a new tab by itself.
	 */
	readonly externalLinks: Capability<ExternalLinks>;
	readonly storage: Capability<PreferenceStorage>;
	readonly lifecycle: Capability<Lifecycle>;
	/** Leaving this version for a newer one, where the platform has a way. */
	readonly relaunch: Capability<Relaunch>;
	/** An on-screen keyboard, for a controller with no keys. */
	readonly keyboard: Unavailable;
	/** The device's thermal state, to lower the quality when it runs hot. */
	readonly thermal: Capability<Thermal>;
	readonly purchases: Unavailable;
}
