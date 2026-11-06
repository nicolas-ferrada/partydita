// The Discord platform, created for a page that Discord opened as an Activity.
import { preferenceStorage, UNAVAILABLE, type Device, type Platform } from '@partydita/core';

/** The part of the SDK this platform uses, so that tests can stand in for it. */
interface Sdk {
	ready(): Promise<void>;
}

/** The SDK's options this platform sets. */
interface SdkOptions {
	readonly disableConsoleLogOverride: boolean;
}

type LoadSdk = () => Promise<{ DiscordSDK: new (clientId: string, options?: SdkOptions) => Sdk }>;

export interface DiscordOptions {
	/** The Discord app's client id, or undefined when the build has none: the SDK then can't start. */
	readonly clientId: string | undefined;
	/** The page's query, where Discord says which kind of device it runs on. */
	readonly query: URLSearchParams;
	/** Loads the SDK. Only tests pass one. */
	readonly loadSdk?: LoadSdk;
}

// A separate chunk, fetched once the first screen is up, so the SDK weighs nothing on the entry.
const importSdk: LoadSdk = () => import('@discord/embedded-app-sdk');

/**
 * The Discord platform. It returns at once and starts the SDK in the background: the first screen
 * never waits for Discord, which may never answer.
 */
export function createDiscordPlatform({
	clientId,
	query,
	loadSdk = importSdk,
}: DiscordOptions): Platform {
	const ready = start(clientId, loadSdk);
	// Whoever asks reads the failure from ready(). Until someone does, it isn't an unhandled one.
	ready.catch(() => {});
	return {
		id: 'discord',
		name: 'platform.discord',
		// Discord tells an app the player's locale only once they authorize it, at sign-in.
		locale: undefined,
		device: deviceIn(query),
		hardwareAccelerationHelp: 'help.hardwareAcceleration.discord',
		identity: UNAVAILABLE,
		invite: UNAVAILABLE,
		storage: preferenceStorage(() => window.localStorage),
		lifecycle: { available: true, ready: () => ready },
		keyboard: UNAVAILABLE,
		thermal: UNAVAILABLE,
		purchases: UNAVAILABLE,
	};
}

async function start(clientId: string | undefined, loadSdk: LoadSdk): Promise<void> {
	if (!clientId) throw new Error('The build has no Discord client id');
	const { DiscordSDK } = await loadSdk();
	// By default the SDK forwards every console message to the Discord client. Logs stay on the
	// device instead, so nothing the app ever logs can leave it that way.
	await new DiscordSDK(clientId, { disableConsoleLogOverride: true }).ready();
}

/** The kind of device Discord reports in the query it opens the Activity with. */
function deviceIn(query: URLSearchParams): Device | undefined {
	const platform = query.get('platform');
	return platform === 'desktop' || platform === 'mobile' ? platform : undefined;
}
