// The Platform interface: what each platform offers the app, each capability present or unavailable.
import type { ActivityChannel, RoomPlatform } from '@partydita/protocol';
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
	/** The way out the app offers once `ready` rejects, where nothing else can go on. */
	readonly failure: LifecycleFailure;
}

/** What the player does where the platform couldn't get ready, as the app's error says it. */
export interface LifecycleFailure {
	/** What to do, under the app's own words that something went wrong. */
	readonly hint: MessageKey;
	/** What the button that does it says. */
	readonly label: MessageKey;
	/**
	 * Does it, whether the platform got ready or not, with a message for the player where the
	 * platform shows one, in the language that `t` translates to.
	 */
	run(t: Translate): void;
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

/** Who has the Activity the app runs in open, as the platform tells it with nothing asked of the player. */
export interface ActivityPeople {
	/**
	 * Calls `run` with how many people have the Activity open, the player among them, once the
	 * platform knows, and again on every change. Where the platform can't tell, it never calls it.
	 * Returns the function that stops it.
	 */
	follow(run: (count: number) => void): () => void;
}

/**
 * A room to invite friends to: its code, its link for a browser to open, and the line that says
 * what it is, in the language on screen, for a platform that sends words with the link.
 */
export interface RoomInvite {
	readonly code: string;
	readonly link: string;
	readonly message: string;
}

/**
 * How an invite went:
 * - `dialog`: the platform's own invite dialog opened, where the player picks whom to invite.
 * - `shared`: the system's share sheet shared the link.
 * - `copied`: the link, with its line where the platform sends one, is on the clipboard, for the
 *   player to paste.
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
	/**
	 * Copying the room's link alone, beside the invite, where the platform invites by that link, as
	 * a browser's share sheet or clipboard do, for the player to paste anywhere. Unavailable where
	 * the platform's invite is its own, as Discord's dialog, which brings friends into the Activity
	 * rather than to the link.
	 */
	readonly linkCopy: Capability<TextClipboard>;
}

/** Copying a text to the clipboard, for the player to paste anywhere. */
export interface TextClipboard {
	/**
	 * Copies `text`, and settles with whether it did. It never rejects. A browser copies only right
	 * after the player presses something, so it's called straight from the press, with nothing
	 * awaited before it.
	 */
	copy(text: string): Promise<boolean>;
}

/**
 * How sharing a text went:
 * - `dialog`: the platform's own share dialog took it, and says itself how it went.
 * - `shared`: the system's share sheet shared it.
 * - `cancelled`: the player closed the sheet or the dialog without sharing, which needs no message.
 * - `failed`: the platform refused or couldn't, which the capability's `failure` says.
 */
export type TextShareOutcome = 'dialog' | 'shared' | 'cancelled' | 'failed';

/**
 * Sharing a text the player made, such as a result, the platform's own way. Where it's unavailable,
 * the caller offers copying it instead.
 */
export interface TextShare {
	/** What the button that shares says, such as sharing on the platform by name. */
	readonly label: MessageKey;
	/** The line that says it failed, in the platform's words, pointing to copying it instead. */
	readonly failure: MessageKey;
	/**
	 * Shares `text`, and settles with how it went. It never rejects: a refusal or a failure settles
	 * as `failed`. It's called straight from the press, with nothing awaited before it.
	 */
	share(text: string): Promise<TextShareOutcome>;
}

/** An image to share: a PNG, its file's name, and the line of text that goes with it. */
export interface ImageToShare {
	readonly png: Blob;
	readonly name: string;
	readonly text: string;
}

/**
 * How sharing an image went:
 * - `shared`: the system's share sheet shared it, or the platform's own share dialog took it and
 *   says itself how it went.
 * - `downloaded`: the image was saved to the device as a download.
 * - `cancelled`: the player closed the sheet without sharing, which needs no message.
 * - `failed`: the platform refused or couldn't, and the caller can ask for a screenshot instead.
 */
export type ImageShareOutcome = 'shared' | 'downloaded' | 'cancelled' | 'failed';

/**
 * Sharing an image, such as a result drawn on the device, the platform's own way. Where it's
 * unavailable, the caller shows the image for the player to take a screenshot.
 */
export interface ImageShare {
	/** What the button that shares says: sharing, or saving the image where it can only do that. */
	readonly label: MessageKey;
	/**
	 * Shares `image`, and settles with how it went. It never rejects: a refusal or a failure settles
	 * as `failed`. A browser shares only right after the player presses something, so the PNG is
	 * ready before the press, and this is called straight from it, with nothing awaited before it.
	 */
	share(image: ImageToShare): Promise<ImageShareOutcome>;
}

/** How the player leaves this version of the app for a newer one that's out. */
export interface Relaunch {
	/** What the button that does it says, such as reloading or closing the app. */
	readonly label: MessageKey;
	/**
	 * The line that says this version doesn't have a game the room names, and how the button gets
	 * one that has it, back in the same room.
	 */
	readonly missingGame: MessageKey;
	/**
	 * Leaves this version: reloads the app, or closes it with a message asking the player to open it
	 * again, in the language that `t` translates to.
	 */
	run(t: Translate): void;
}

/** Closing the app itself, as the player would. */
export interface AppClose {
	/** Closes it, with nothing said to the player, who chose to go. */
	run(): void;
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
	/**
	 * The server's channel the Activity runs in, as Discord names it when it opens the Activity
	 * there. Undefined in a DM or a group DM, which belong to no server, and where the app runs in no
	 * Activity.
	 */
	readonly activityChannel: ActivityChannel | undefined;
	/** Where the player plays, as a room shows it to the others. */
	readonly roomPlatform: RoomPlatform;
	/**
	 * The source of the link that opened the app, cleaned as it's sent (protocol's `linkSource`): read
	 * once, as the platform's created, and kept in memory only, never on the device. Undefined where
	 * no link said one.
	 */
	readonly linkSource: string | undefined;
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
	/**
	 * How many people have the Activity the app runs in open, as inside a Discord Activity, which
	 * tells it with no permission asked. Unavailable where the app runs in no Activity.
	 */
	readonly activityPeople: Capability<ActivityPeople>;
	/**
	 * Inviting friends to a room: the platform's own dialog, or a share sheet or the clipboard, with
	 * the room's line and its link; and where it invites by the link, copying the link alone.
	 */
	readonly invite: Capability<Invite>;
	/** Copying a text, such as a result, for the player to paste anywhere. */
	readonly clipboard: Capability<TextClipboard>;
	/**
	 * Sharing a text, such as a result: the platform's own share dialog, or the system's share
	 * sheet. Unavailable where there's neither, as in a browser without a share sheet.
	 */
	readonly textShare: Capability<TextShare>;
	/**
	 * Sharing an image, such as a result drawn on the device: the system's share sheet, a download,
	 * or the platform's own share dialog, as Discord's on a computer. Unavailable where the platform
	 * can do none of them, as in Discord's apps on a phone.
	 */
	readonly imageShare: Capability<ImageShare>;
	/**
	 * Opening a page outside the app, such as the terms, where a link from the page can't, as from
	 * Discord's Activity frame. Unavailable where a link opens in a new tab by itself.
	 */
	readonly externalLinks: Capability<ExternalLinks>;
	readonly storage: Capability<PreferenceStorage>;
	readonly lifecycle: Capability<Lifecycle>;
	/** Leaving this version for a newer one, where the platform has a way. */
	readonly relaunch: Capability<Relaunch>;
	/**
	 * Closing the app itself, where the platform can, as Discord's Activity, which the player opens
	 * again from Discord. Unavailable where the page can't close itself, as a browser's tab, which
	 * only the player closes.
	 */
	readonly close: Capability<AppClose>;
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
	readonly purchases: Unavailable;
}
