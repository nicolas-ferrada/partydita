// The Discord platform, created for a page that Discord opened as an Activity.
import {
	identityStorage,
	preferenceStorage,
	UNAVAILABLE,
	type Authorization,
	type Device,
	type InviteOutcome,
	type Platform,
	type TextShareOutcome,
	type Timers,
} from '@partydita/core';
import type { RoomPlatform } from '@partydita/protocol';
import { createDiscordClipboard } from './copy';
import { createThermalReports } from './thermal';

/** What the platform asks of `authorize`: a code for the player's identity, and nothing more. */
interface AuthorizeArgs {
	readonly client_id: string;
	readonly response_type: 'code';
	/** A player who already authorized the app isn't asked again. */
	readonly prompt: 'none';
	readonly scope: 'identify'[];
}

/** The part of the SDK this platform uses, so that tests can stand in for it. */
interface Sdk {
	/** The id of the Activity's instance, which the SDK reads as it starts. */
	readonly instanceId: string;
	ready(): Promise<void>;
	subscribe(
		event: 'THERMAL_STATE_UPDATE',
		listener: (event: { readonly thermal_state: unknown }) => unknown,
	): Promise<unknown>;
	close(code: number, message: string): void;
	readonly commands: {
		authorize(args: AuthorizeArgs): Promise<{ readonly code: string }>;
		openExternalLink(args: { readonly url: string }): Promise<unknown>;
		openInviteDialog(): Promise<unknown>;
		shareLink(args: { readonly message: string }): Promise<{ readonly success: boolean }>;
	};
}

/** The SDK's options this platform sets. */
interface SdkOptions {
	readonly disableConsoleLogOverride: boolean;
}

/** The part of the SDK's module this platform uses. */
interface SdkModule {
	readonly DiscordSDK: new (clientId: string, options?: SdkOptions) => Sdk;
	/**
	 * The codes an Activity closes with. With the normal one, Discord shows the player no message,
	 * so the platform closes with another.
	 */
	readonly RPCCloseCodes: { readonly CLOSE_UNSUPPORTED: number };
}

type LoadSdk = () => Promise<SdkModule>;

/** The SDK, created for the Discord app's client id, and the code it closes the Activity with. */
interface Created {
	readonly sdk: Sdk;
	readonly clientId: string;
	readonly closeCode: number;
}

/** What the platform asks of Discord, once the SDK is ready. */
interface Discord {
	authorize(): Promise<Authorization>;
	/** Opens an absolute URL outside Discord. */
	openExternalLink(url: string): void;
	/** The id of the Activity's instance. */
	readonly instanceId: string;
	/** Opens Discord's invite dialog, and settles with how it went: it never rejects. */
	invite(): Promise<InviteOutcome>;
	/** Opens Discord's share dialog with `message`, and settles with how it went: it never rejects. */
	share(message: string): Promise<TextShareOutcome>;
}

export interface DiscordOptions {
	/** The Discord app's client id, or undefined when the build has none: the SDK then can't start. */
	readonly clientId: string | undefined;
	/** The page's query, where Discord says which kind of device it runs on. */
	readonly query: URLSearchParams;
	/** Loads the SDK. Only tests pass one. */
	readonly loadSdk?: LoadSdk;
	/** The page's timers, which the wait for Discord runs on. */
	readonly timers: Timers;
}

// A separate chunk, fetched once the first screen is up, so the SDK weighs nothing on the entry.
const importSdk: LoadSdk = () => import('@discord/embedded-app-sdk');

/**
 * How long the platform waits for Discord to say it's ready, from the page's start. Discord answers
 * in a second or two, and sends it once per Activity, so a page reloaded inside one never gets it:
 * past this, the platform stops waiting, and the app says to close the Activity.
 */
export const READY_TIMEOUT_MS = 20_000;

// Discord's RPC error for a failed OAuth2 request, which `authorize` answers when the player declines
// in Discord's dialog. The SDK's own list of RPC error codes leaves it out.
const OAUTH2_ERROR = 5000;

const DECLINED: Authorization = { kind: 'declined' };

const FAILED: InviteOutcome = 'failed';

const SHARE_FAILED: TextShareOutcome = 'failed';

/** Where the player plays, as a room shows it, on each kind of device Discord names. */
const ROOM_PLATFORMS = {
	desktop: 'discord-desktop',
	mobile: 'discord-mobile',
} as const satisfies Record<Device, RoomPlatform>;

/**
 * The Discord platform. It returns at once and starts the SDK in the background: the first screen
 * never waits for Discord, which may never answer, and the platform stops waiting for it after
 * `READY_TIMEOUT_MS`.
 */
export function createDiscordPlatform({
	clientId,
	query,
	loadSdk = importSdk,
	timers,
}: DiscordOptions): Platform {
	const { thermal, report } = createThermalReports();
	const created = create(clientId, loadSdk);
	const started = withinTime(start(created, report), READY_TIMEOUT_MS, timers);
	const ready = started.then(() => {});
	// Whoever asks reads the failure from ready(). Until someone does, it isn't an unhandled one.
	ready.catch(() => {});
	/**
	 * Closes the Activity with `message` for the player. The SDK sends it straight to Discord's
	 * frame, so it works whether Discord ever answered or not. Without the SDK, there's nothing to
	 * close it with.
	 */
	const close = (message: string): void => {
		created.then(({ sdk, closeCode }) => sdk.close(closeCode, message)).catch(() => {});
	};
	const device = deviceIn(query);
	return {
		id: 'discord',
		name: 'platform.discord',
		// Discord's SDK reads the player's locale only once it's authenticated with Discord's own
		// token, which the app doesn't get on every sign-in, so the locale would come on some starts
		// and not others. The app goes by the browser's languages instead.
		locale: undefined,
		device,
		// Discord's app on a computer or on a phone, where Discord names which, and else just Discord.
		roomPlatform: device === undefined ? 'discord' : ROOM_PLATFORMS[device],
		hardwareAccelerationHelp: 'help.hardwareAcceleration.discord',
		// The Activity signs the player in with their Discord account by itself: no entry. Its page
		// can't leave Discord's frame for a provider's sign-in.
		identity: {
			available: true,
			...identityStorage(() => window.localStorage),
			entry: UNAVAILABLE,
			signIn: { available: true, authorize: () => started.then((discord) => discord.authorize()) },
			redirect: UNAVAILABLE,
		},
		// Everyone in the same Activity instance shares its room.
		activityRoom: {
			available: true,
			instanceId: () => started.then((discord) => discord.instanceId),
		},
		// Discord's dialog invites to this Activity, and so to its room: it needs neither the room's
		// code, nor its link, nor its line, and Discord writes its own invite. The room's link opens
		// the room in a browser, out of the Activity, so it isn't offered to copy beside it.
		invite: {
			available: true,
			toRoom: () =>
				started.then(
					(discord) => discord.invite(),
					() => FAILED,
				),
			linkCopy: UNAVAILABLE,
		},
		// The frame blocks the browser's asynchronous clipboard: the older copy command goes first.
		clipboard: { available: true, ...createDiscordClipboard(() => window) },
		// Discord's share dialog, with the text as its message beside the Activity's link.
		textShare: {
			available: true,
			label: 'share.onDiscord',
			failure: 'share.discordFailed',
			share: (text) =>
				started.then(
					(discord) => discord.share(text),
					() => SHARE_FAILED,
				),
		},
		// Discord's frame neither shares files nor downloads them: the caller shows the image for a
		// screenshot.
		imageShare: UNAVAILABLE,
		// A link from the Activity's frame doesn't open: Discord opens it in the player's browser.
		externalLinks: {
			available: true,
			open: (url) => {
				// Without the SDK ready, there's nothing to open it with.
				started.then((discord) => discord.openExternalLink(url)).catch(() => {});
			},
		},
		storage: preferenceStorage(() => window.localStorage),
		// Discord sends its ready signal once per Activity, so a page reloaded in one never gets it,
		// and trying again there can't either: where it never came, closing the Activity is the way
		// out, and the player opens it again.
		lifecycle: {
			available: true,
			ready: () => ready,
			failure: {
				hint: 'platformFailed.reopen',
				label: 'newVersion.closeActivity',
				run: (t) => close(t('platformFailed.closed')),
			},
		},
		// For the same reason, a reload would never get the ready signal: the player closes the
		// Activity and opens it again on the new version.
		relaunch: {
			available: true,
			label: 'newVersion.closeActivity',
			missingGame: 'newVersion.missingGameReopen',
			run: (t) => close(t('newVersion.openAgain')),
		},
		keyboard: UNAVAILABLE,
		// Discord's mobile app reports it. Elsewhere it stays unknown, which lowers nothing.
		thermal: { available: true, subscribe: thermal.subscribe },
		// The SDK's SPEAKING_START and SPEAKING_STOP events need the `rpc.voice.read` scope, on an SDK
		// authenticated with the player's Discord token. The app asks only for `identify`, never
		// keeps that token, and the room doesn't say which Discord account each member is.
		speaking: UNAVAILABLE,
		purchases: UNAVAILABLE,
	};
}

/** Loads the SDK and creates it, which sends Discord its handshake. */
async function create(clientId: string | undefined, loadSdk: LoadSdk): Promise<Created> {
	if (!clientId) throw new Error('The build has no Discord client id');
	const { DiscordSDK, RPCCloseCodes } = await loadSdk();
	// By default the SDK forwards every console message to the Discord client. Logs stay on the
	// device instead, so nothing the app ever logs can leave it that way.
	const sdk = new DiscordSDK(clientId, { disableConsoleLogOverride: true });
	// Any code but the normal one has Discord show the player the message it closes with.
	return { sdk, clientId, closeCode: RPCCloseCodes.CLOSE_UNSUPPORTED };
}

/**
 * Settles as `promise` does, or rejects once `ms` have passed on `timers` without it settling, and
 * then nothing more waits for it.
 */
function withinTime<Value>(promise: Promise<Value>, ms: number, timers: Timers): Promise<Value> {
	return new Promise((resolve, reject) => {
		const timer = timers.setTimeout(() => reject(new Error('Discord never said it was ready')), ms);
		promise.then(
			(value) => {
				timers.clearTimeout(timer);
				resolve(value);
			},
			(error: unknown) => {
				timers.clearTimeout(timer);
				reject(error);
			},
		);
	});
}

/** Settles once the SDK is ready, with what the platform asks of Discord. */
async function start(
	created: Promise<Created>,
	reportThermal: (value: unknown) => void,
): Promise<Discord> {
	const { sdk, clientId } = await created;
	await sdk.ready();
	// Discord takes the SDK's commands once it's ready. Getting ready doesn't wait for this one.
	void followThermal(sdk, reportThermal);
	return {
		authorize: () => authorize(sdk, clientId),
		openExternalLink: (url) => {
			// The player may say no to leaving Discord, which needs nothing more.
			sdk.commands.openExternalLink({ url }).catch(() => {});
		},
		instanceId: sdk.instanceId,
		invite: () => openInviteDialog(sdk),
		share: (message) => shareLink(sdk, message),
	};
}

/**
 * Opens Discord's share dialog, which needs no scope, with `message` beside the Activity's link.
 * Discord says itself how it went from there: a message sent, or the link copied.
 */
async function shareLink(sdk: Sdk, message: string): Promise<TextShareOutcome> {
	try {
		const { success } = await sdk.commands.shareLink({ message });
		return success ? 'dialog' : 'cancelled';
	} catch {
		return SHARE_FAILED;
	}
}

/**
 * Opens Discord's invite dialog, which needs no scope. Discord refuses it in a DM or a group DM,
 * and where the player may not create an invite to the channel: the caller shows the room's code
 * then.
 */
async function openInviteDialog(sdk: Sdk): Promise<InviteOutcome> {
	try {
		await sdk.commands.openInviteDialog();
		return 'dialog';
	} catch {
		return FAILED;
	}
}

/**
 * Asks Discord for a code with the `identify` scope, which only names the player. Discord asks the
 * player in a dialog the first time, and never again once they agreed.
 */
async function authorize(sdk: Sdk, clientId: string): Promise<Authorization> {
	try {
		const { code } = await sdk.commands.authorize({
			client_id: clientId,
			response_type: 'code',
			prompt: 'none',
			scope: ['identify'],
		});
		return { kind: 'code', code };
	} catch (error) {
		if (isOAuth2Error(error)) return DECLINED;
		throw error;
	}
}

/** Whether a command failed with Discord's OAuth2 error: the SDK rejects with `{ code, message }`. */
function isOAuth2Error(error: unknown): boolean {
	return (
		typeof error === 'object' && error !== null && 'code' in error && error.code === OAUTH2_ERROR
	);
}

/**
 * Reports each thermal state Discord sends. The event needs no authorization, so it starts before
 * sign-in. If subscribing fails, the state stays unknown.
 */
async function followThermal(sdk: Sdk, report: (value: unknown) => void): Promise<void> {
	try {
		await sdk.subscribe('THERMAL_STATE_UPDATE', (event) => report(event.thermal_state));
	} catch {
		// Nothing to do: an unknown state lowers nothing, and the reason holds nothing to act on.
	}
}

/** The kind of device Discord reports in the query it opens the Activity with. */
function deviceIn(query: URLSearchParams): Device | undefined {
	const platform = query.get('platform');
	return platform === 'desktop' || platform === 'mobile' ? platform : undefined;
}
