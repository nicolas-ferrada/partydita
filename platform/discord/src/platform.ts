// The Discord platform, created for a page that Discord opened as an Activity.
import {
	identityStorage,
	preferenceStorage,
	UNAVAILABLE,
	type Device,
	type Platform,
} from '@partydita/core';
import { createThermalReports } from './thermal';

/** The part of the SDK this platform uses, so that tests can stand in for it. */
interface Sdk {
	ready(): Promise<void>;
	subscribe(
		event: 'THERMAL_STATE_UPDATE',
		listener: (event: { readonly thermal_state: unknown }) => unknown,
	): Promise<unknown>;
	close(code: number, message: string): void;
}

/** The SDK's options this platform sets. */
interface SdkOptions {
	readonly disableConsoleLogOverride: boolean;
}

/** The part of the SDK's module this platform uses. */
interface SdkModule {
	readonly DiscordSDK: new (clientId: string, options?: SdkOptions) => Sdk;
	/** The codes an Activity closes with, the normal one among them. */
	readonly RPCCloseCodes: { readonly CLOSE_NORMAL: number };
}

type LoadSdk = () => Promise<SdkModule>;

/** Closes the Activity, with a message for the player. */
type Close = (message: string) => void;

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
	const { thermal, report } = createThermalReports();
	const started = start(clientId, loadSdk, report);
	const ready = started.then(() => {});
	// Whoever asks reads the failure from ready(). Until someone does, it isn't an unhandled one.
	ready.catch(() => {});
	return {
		id: 'discord',
		name: 'platform.discord',
		// Discord tells an app the player's locale only once they authorize it, at sign-in.
		locale: undefined,
		device: deviceIn(query),
		hardwareAccelerationHelp: 'help.hardwareAcceleration.discord',
		// The Activity signs the player in with Discord by itself: no entry.
		identity: {
			available: true,
			...identityStorage(() => window.localStorage),
			entry: UNAVAILABLE,
		},
		invite: UNAVAILABLE,
		storage: preferenceStorage(() => window.localStorage),
		lifecycle: { available: true, ready: () => ready },
		// Discord sends its ready signal once per Activity, so a reloaded page would never get it.
		// Closing the Activity is the way out, and the player opens it again on the new version.
		relaunch: {
			available: true,
			label: 'newVersion.closeActivity',
			run: (t) => {
				const message = t('newVersion.openAgain');
				// Without the SDK ready, there's nothing to close the Activity with.
				started.then((close) => close(message)).catch(() => {});
			},
		},
		keyboard: UNAVAILABLE,
		// Discord's mobile app reports it. Elsewhere it stays unknown, which lowers nothing.
		thermal: { available: true, subscribe: thermal.subscribe },
		purchases: UNAVAILABLE,
	};
}

/** Starts the SDK, and settles once it's ready with the way to close the Activity. */
async function start(
	clientId: string | undefined,
	loadSdk: LoadSdk,
	reportThermal: (value: unknown) => void,
): Promise<Close> {
	if (!clientId) throw new Error('The build has no Discord client id');
	const { DiscordSDK, RPCCloseCodes } = await loadSdk();
	// By default the SDK forwards every console message to the Discord client. Logs stay on the
	// device instead, so nothing the app ever logs can leave it that way.
	const sdk = new DiscordSDK(clientId, { disableConsoleLogOverride: true });
	await sdk.ready();
	// Discord takes the SDK's commands once it's ready. Getting ready doesn't wait for this one.
	void followThermal(sdk, reportThermal);
	return (message) => sdk.close(RPCCloseCodes.CLOSE_NORMAL, message);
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
