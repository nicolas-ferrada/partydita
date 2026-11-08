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
	const { thermal, report } = createThermalReports();
	const ready = start(clientId, loadSdk, report);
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
		keyboard: UNAVAILABLE,
		// Discord's mobile app reports it. Elsewhere it stays unknown, which lowers nothing.
		thermal: { available: true, subscribe: thermal.subscribe },
		purchases: UNAVAILABLE,
	};
}

async function start(
	clientId: string | undefined,
	loadSdk: LoadSdk,
	reportThermal: (value: unknown) => void,
): Promise<void> {
	if (!clientId) throw new Error('The build has no Discord client id');
	const { DiscordSDK } = await loadSdk();
	// By default the SDK forwards every console message to the Discord client. Logs stay on the
	// device instead, so nothing the app ever logs can leave it that way.
	const sdk = new DiscordSDK(clientId, { disableConsoleLogOverride: true });
	await sdk.ready();
	// Discord takes the SDK's commands once it's ready. Getting ready doesn't wait for this one.
	void followThermal(sdk, reportThermal);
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
