// The Platform interface: what each platform offers the app, each capability present or unavailable.
import type { RoomPlatform } from '@partydita/protocol';
import type { Capability, Unavailable } from './capability';
import type { MessageKey } from './i18n/messages';
import type { Translate } from './i18n/translate';
import type { Identity } from './identity';
import type { Thermal } from './thermal';

/** The kind of device, as a platform that knows it reports it. */
export type Device = 'desktop' | 'mobile';

/**
 * Preferences saved on the device, and the few small things the app keeps with them: what each game
 * keeps, and the id of the room whose audience the player is in.
 */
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

/** The room of the Activity the app runs in, which everyone in that Activity shares. */
export interface ActivityRoom {
	/**
	 * The Activity instance's id, which the server finds its room by. Settles once the platform is
	 * ready, and rejects if it can't get there.
	 */
	instanceId(): Promise<string>;
}

/** A room to invite friends to: its code, and its link for a browser to open. */
export interface RoomInvite {
	readonly code: string;
	readonly link: string;
}

/**
 * How an invite went:
 * - `dialog`: the platform's own invite dialog opened, where the player picks whom to invite.
 * - `shared`: the system's share sheet shared the link.
 * - `copied`: the link is on the clipboard, for the player to paste.
 * - `cancelled`: the player closed the share sheet without sharing, which needs no message.
 * - `failed`: the platform refused or couldn't, and the caller can show the room's code instead.
 */
export type InviteOutcome = 'dialog' | 'shared' | 'copied' | 'cancelled' | 'failed';

/** Inviting friends to a room, the platform's own way. */
export interface Invite {
	/**
	 * Invites friends to `room`, and settles with how it went. It never rejects: a refusal or a
	 * failure settles as `failed`. A browser shares or copies only right after the player presses
	 * something, so it's called straight from the press, with nothing awaited before it.
	 */
	toRoom(room: RoomInvite): Promise<InviteOutcome>;
}

/** Copying text to the clipboard, for the player to paste elsewhere. */
export interface Clipboard {
	/**
	 * Copies `text`, and settles with whether it could. It never rejects: a refusal settles as
	 * false. A browser copies only right after the player presses something, so it's called straight
	 * from the press, with nothing awaited before it.
	 */
	copy(text: string): Promise<boolean>;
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

/** Whether the page is on air: the program that shows it, as OBS, streams or records. */
export interface OnAir {
	/**
	 * A store's subscribe: calls `run` with whether the page is on air once that's known, and again
	 * on every change. Until it's known, and where the program doesn't let the page know, it never
	 * calls. Returns the function that stops it.
	 */
	subscribe(run: (on: boolean) => void): () => void;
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
	/** Where the player plays, as a room shows it to the others. */
	readonly roomPlatform: RoomPlatform;
	/** How to turn hardware acceleration on wherever the player is. */
	readonly hardwareAccelerationHelp: MessageKey;

	/**
	 * The session token for the server, kept on the device apart from the preferences, whether a
	 * player with no session signs in on an entry or the platform signs them in by itself, and
	 * whether a provider's sign-in takes the whole page there and back.
	 */
	readonly identity: Capability<Identity>;
	/**
	 * The room of the Activity the app runs in, as inside a Discord Activity, where everyone in it
	 * shares one room. Unavailable where the app runs in no Activity.
	 */
	readonly activityRoom: Capability<ActivityRoom>;
	/** Inviting friends to a room: the platform's own dialog, a share sheet or a copied link. */
	readonly invite: Capability<Invite>;
	/**
	 * Opening a page outside the app, such as the terms, where a link from the page can't, as from
	 * Discord's Activity frame. Unavailable where a link opens in a new tab by itself.
	 */
	readonly externalLinks: Capability<ExternalLinks>;
	/**
	 * Copying text to the clipboard, such as the OBS link. Where the platform has one, a copy may
	 * still fail, as in a frame not allowed to write to it.
	 */
	readonly clipboard: Capability<Clipboard>;
	readonly storage: Capability<PreferenceStorage>;
	readonly lifecycle: Capability<Lifecycle>;
	/** Leaving this version for a newer one, where the platform has a way. */
	readonly relaunch: Capability<Relaunch>;
	/** An on-screen keyboard, for a controller with no keys. */
	readonly keyboard: Unavailable;
	/** The device's thermal state, to lower the quality when it runs hot. */
	readonly thermal: Capability<Thermal>;
	/**
	 * Who is speaking on the call the players share, for the plaza to show on their avatars.
	 * Unavailable on every platform so far: a browser has no call, and Discord tells it only to an
	 * app it has authenticated with a scope to read voice, which the app doesn't ask for.
	 */
	readonly speaking: Unavailable;
	/**
	 * Whether the page is on air, for the stream page to tell the room. Only a page that OBS shows
	 * can know it: unavailable anywhere else.
	 */
	readonly onAir: Capability<OnAir>;
	readonly purchases: Unavailable;
}
