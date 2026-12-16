// The Discord platform, created for a page that Discord opened as an Activity.
import {
	identityStorage,
	preferenceStorage,
	UNAVAILABLE,
	type Authorization,
	type Device,
	type ImageShareOutcome,
	type ImageToShare,
	type InviteOutcome,
	type Platform,
	type TextShareOutcome,
	type Timers,
} from '@partydita/core';
import { linkSource, type ActivityChannel, type RoomPlatform } from '@partydita/protocol';
import { createDiscordClipboard } from './copy';
import type { DiscordFetch } from './moment';
import { createPeopleReports } from './people';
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
	subscribe(
		event: 'ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE',
		listener: (event: { readonly participants: unknown }) => unknown,
	): Promise<unknown>;
	close(code: number, message: string): void;
	readonly commands: {
		authorize(args: AuthorizeArgs): Promise<{ readonly code: string }>;
		authenticate(args: { readonly access_token: string }): Promise<unknown>;
		openShareMomentDialog(args: { readonly mediaUrl: string }): Promise<unknown>;
		openExternalLink(args: { readonly url: string }): Promise<unknown>;
		openInviteDialog(): Promise<unknown>;
		shareLink(args: { readonly message: string }): Promise<{ readonly success: boolean }>;
		getActivityInstanceConnectedParticipants(): Promise<{ readonly participants: unknown }>;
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
	 * so the platform closes with another where it has one to show.
	 */
	readonly RPCCloseCodes: { readonly CLOSE_NORMAL: number; readonly CLOSE_UNSUPPORTED: number };
}

type LoadSdk = () => Promise<SdkModule>;

/**
 * The SDK, created for the Discord app's client id, and the codes it closes the Activity with: one
 * that has Discord show its message, and the normal one, which shows none.
 */
interface Created {
	readonly sdk: Sdk;
	readonly clientId: string;
	readonly closeCode: number;
	readonly quietCode: number;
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
	/**
	 * Authenticates the SDK with Discord's token for the player's account, and settles with what
	 * that opens, or with undefined where Discord refused it: it never rejects.
	 */
	authenticate(token: string): Promise<Account | undefined>;
}

/** What the platform does with the player's Discord account, once the SDK is authenticated. */
interface Account {
	/** Shares an image to Discord's chat, and settles with how it went: it never rejects. */
	shareImage(image: ImageToShare): Promise<ImageShareOutcome>;
}

export interface DiscordOptions {
	/** The Discord app's client id, or undefined when the build has none: the SDK then can't start. */
	readonly clientId: string | undefined;
	/**
	 * The page's query, where Discord says which kind of device it runs on, which server's channel
	 * the Activity runs in, and the launch's custom id.
	 */
	readonly query: URLSearchParams;
	/** Loads the SDK. Only tests pass one. */
	readonly loadSdk?: LoadSdk;
	/** Sends a request to Discord's API, as the page's `fetch` does. Only tests pass one. */
	readonly fetch?: DiscordFetch;
	/** The page's timers, which the wait for Discord runs on. */
	readonly timers: Timers;
}

// A separate chunk, fetched once the first screen is up, so the SDK weighs nothing on the entry.
const importSdk: LoadSdk = () => import('@discord/embedded-app-sdk');

// A chunk of its own, fetched on the first share to Discord's chat: every player's entry holds this
// platform, and few ever share.
const importMoment = () => import('./moment');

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

const IMAGE_SHARE_FAILED: ImageShareOutcome = 'failed';

const pageFetch: DiscordFetch = (url, init) => window.fetch(url, init);

/** The query parameter Discord opens the Activity with the launch's custom id in. */
const CUSTOM_ID_PARAM = 'custom_id';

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
	fetch = pageFetch,
	timers,
}: DiscordOptions): Platform {
	const { thermal, report } = createThermalReports();
	const { people, report: reportPeople } = createPeopleReports();
	const created = create(clientId, loadSdk);
	const started = withinTime(
		start(created, { thermal: report, people: reportPeople }, fetch),
		READY_TIMEOUT_MS,
		timers,
	);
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
	/** Closes the Activity with no message, as the player would: they chose to go. */
	const closeQuietly = (): void => {
		created.then(({ sdk, quietCode }) => sdk.close(quietCode, '')).catch(() => {});
	};
	const device = deviceIn(query);
	// Discord's share of an image to its chat (`openShareMomentDialog`) runs in its app on a computer
	// and in a browser, never in its apps on a phone, where the image shows for a screenshot instead.
	const sharesImages = device === 'desktop';
	// The player's Discord account, once the app hands the platform a token for it: undefined until
	// then, and settling with undefined where Discord refused every token so far.
	let account: Promise<Account | undefined> | undefined;
	const authenticate = (token: string): void => {
		const before = account ?? Promise.resolve(undefined);
		account = before.then(
			(open) =>
				open ??
				started.then(
					(discord) => discord.authenticate(token),
					() => undefined,
				),
		);
	};
	return {
		id: 'discord',
		name: 'platform.discord',
		// Discord's SDK reads the player's locale only once it's authenticated with Discord's own
		// token, which the app doesn't get on every sign-in, so the locale would come on some starts
		// and not others. The app goes by the browser's languages instead.
		locale: undefined,
		device,
		activityChannel: channelIn(query),
		// Discord's app on a computer or on a phone, where Discord names which, and else just Discord.
		roomPlatform: device === undefined ? 'discord' : ROOM_PLATFORMS[device],
		// The launch's custom id, which a link to the Activity may carry: as the query names it, where
		// its SDK reads `customId` from, read as the platform's created, without waiting for the SDK.
		linkSource: linkSource(query.get(CUSTOM_ID_PARAM)),
		hardwareAccelerationHelp: 'help.hardwareAcceleration.discord',
		// The Activity signs the player in with their Discord account by itself: no entry. Its page
		// can't leave Discord's frame for a provider's sign-in.
		identity: {
			available: true,
			...identityStorage(() => window.localStorage),
			entry: UNAVAILABLE,
			signIn: {
				available: true,
				authorize: () => started.then((discord) => discord.authorize()),
				// Discord's token opens the player's account for what needs it: on every device, the list
				// of who has the Activity open, which Discord gives only to an authenticated SDK, and on a
				// computer, sharing an image.
				account: { available: true, authenticate },
			},
			redirect: UNAVAILABLE,
		},
		// Everyone in the same Activity instance shares its room.
		activityRoom: {
			available: true,
			instanceId: () => started.then((discord) => discord.instanceId),
		},
		// Discord lists who has the Activity's instance open, with no scope beyond the sign-in's: once
		// the player's account opens, and on every change.
		activityPeople: { available: true, follow: people.follow },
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
		// Discord's frame neither shares files nor downloads them. On a computer, Discord's own dialog
		// shares the image to its chat, once the player's account is open; where it never opened, the
		// share fails, and the caller asks for a screenshot. On a phone, the caller shows the image for
		// one.
		imageShare: sharesImages
			? {
					available: true,
					label: 'share.onDiscord',
					share: async (image) => {
						const open = await account;
						return open ? open.shareImage(image) : IMAGE_SHARE_FAILED;
					},
				}
			: UNAVAILABLE,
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
		// The player opens it again from Discord.
		close: { available: true, run: closeQuietly },
		keyboard: UNAVAILABLE,
		// Discord's mobile app reports it. Elsewhere it stays unknown, which lowers nothing.
		thermal: { available: true, subscribe: thermal.subscribe },
		// The SDK's SPEAKING_START and SPEAKING_STOP events need the `rpc.voice.read` scope, on an SDK
		// authenticated with the player's Discord token. The app asks only for `identify`, and the
		// room doesn't say which Discord account each member is.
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
	return {
		sdk,
		clientId,
		closeCode: RPCCloseCodes.CLOSE_UNSUPPORTED,
		quietCode: RPCCloseCodes.CLOSE_NORMAL,
	};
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

/**
 * Where the platform takes what Discord reports by itself: thermal states once the SDK is ready,
 * and lists of the instance's participants once the player's account opens.
 */
interface Reports {
	/** Each thermal state Discord sends. */
	readonly thermal: (value: unknown) => void;
	/** Each list of the instance's participants Discord sends. */
	readonly people: (participants: unknown) => void;
}

/** Settles once the SDK is ready, with what the platform asks of Discord. */
async function start(
	created: Promise<Created>,
	reports: Reports,
	fetch: DiscordFetch,
): Promise<Discord> {
	const { sdk, clientId } = await created;
	await sdk.ready();
	// Discord takes the SDK's commands once it's ready. Getting ready doesn't wait for it.
	void followThermal(sdk, reports.thermal);
	return {
		authorize: () => authorize(sdk, clientId),
		openExternalLink: (url) => {
			// The player may say no to leaving Discord, which needs nothing more.
			sdk.commands.openExternalLink({ url }).catch(() => {});
		},
		instanceId: sdk.instanceId,
		invite: () => openInviteDialog(sdk),
		share: (message) => shareLink(sdk, message),
		authenticate: async (token) => {
			const open = await openAccount(sdk, clientId, token, fetch);
			// The platform hands on a token only until one opens the account, so this runs once.
			if (open !== undefined) void followPeople(sdk, reports.people);
			return open;
		},
	};
}

/**
 * Authenticates the SDK with Discord's token for the player's account, which Discord's share dialog
 * needs with no scope beyond the sign-in's, and settles with what that opens, or with undefined
 * where Discord refused it. The token stays in memory, for the uploads the dialog takes.
 */
async function openAccount(
	sdk: Sdk,
	clientId: string,
	token: string,
	fetch: DiscordFetch,
): Promise<Account | undefined> {
	try {
		await sdk.commands.authenticate({ access_token: token });
	} catch {
		// Nothing to do: the account stays closed, and the reason holds nothing to act on.
		return undefined;
	}
	return {
		async shareImage(image) {
			try {
				const { shareMoment } = await importMoment();
				return await shareMoment(image, {
					fetch,
					clientId,
					token,
					openDialog: (mediaUrl) => sdk.commands.openShareMomentDialog({ mediaUrl }),
				});
			} catch {
				// Its chunk didn't load: nothing to do but say it failed.
				return IMAGE_SHARE_FAILED;
			}
		},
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

/**
 * Reports who has the Activity's instance open: the list Discord gives once asked, and each list
 * its event sends on a change after. Discord refuses both to an SDK that isn't authenticated, though
 * neither needs a scope, so they start only once the player's account opens: the SDK keeps the
 * listener of a subscription Discord refused, and never asks again for that event. A list the event
 * sends before the answer comes is the newer one, and the answer is dropped then. Without the event
 * the count would go stale, so where subscribing fails it's never reported, and stays unknown.
 */
async function followPeople(sdk: Sdk, report: (participants: unknown) => void): Promise<void> {
	let heard = false;
	try {
		await sdk.subscribe('ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE', (event) => {
			heard = true;
			report(event.participants);
		});
		const { participants } = await sdk.commands.getActivityInstanceConnectedParticipants();
		if (!heard) report(participants);
	} catch {
		// Nothing to do: an unknown count offers nothing, and the reason holds nothing to act on.
	}
}

/**
 * The server's channel Discord opened the Activity in, as the query names it, where its SDK reads
 * `guildId` and `channelId` from: none in a DM or a group DM, which have no server, nor where an id
 * is missing or isn't one of Discord's, which are written in digits.
 */
function channelIn(query: URLSearchParams): ActivityChannel | undefined {
	const guildId = query.get('guild_id');
	const channelId = query.get('channel_id');
	return isDiscordId(guildId) && isDiscordId(channelId) ? { guildId, channelId } : undefined;
}

function isDiscordId(id: string | null): id is string {
	return id !== null && /^\d+$/.test(id);
}

/** The kind of device Discord reports in the query it opens the Activity with. */
function deviceIn(query: URLSearchParams): Device | undefined {
	const platform = query.get('platform');
	return platform === 'desktop' || platform === 'mobile' ? platform : undefined;
}
