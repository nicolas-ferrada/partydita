import { translator, type Platform, type ThermalState } from '@partydita/core';
import { describe, expect, it, vi } from 'vitest';
import { createDiscordPlatform, type DiscordOptions } from './platform';

const QUERY = new URLSearchParams({
	frame_id: 'frame',
	instance_id: 'instance',
	platform: 'mobile',
});

type ThermalListener = (event: { readonly thermal_state: unknown }) => unknown;

// The SDK's own codes, made up here so that a test sees which one is sent.
const CLOSE_CODES = { CLOSE_NORMAL: 1000 };

/**
 * An SDK whose ready() settles as `ready` does, and whose subscribe() as `subscribe` does,
 * recording the client id it's created with, the events subscribed to and each close() with its
 * code and message. `sendThermal` sends a thermal state to its subscribers, as Discord does.
 */
function fakeSdk(
	ready: () => Promise<void>,
	subscribe: () => Promise<unknown> = () => Promise.resolve(),
) {
	const created: string[] = [];
	const subscribed: string[] = [];
	const closed: [number, string][] = [];
	const listeners: ThermalListener[] = [];
	const loadSdk = vi.fn(async () => ({
		DiscordSDK: class {
			constructor(clientId: string) {
				created.push(clientId);
			}
			ready = ready;
			subscribe = (event: 'THERMAL_STATE_UPDATE', listener: ThermalListener) => {
				subscribed.push(event);
				listeners.push(listener);
				return subscribe();
			};
			close = (code: number, message: string) => {
				closed.push([code, message]);
			};
		},
		RPCCloseCodes: CLOSE_CODES,
	}));
	const sendThermal = (value: unknown) => {
		for (const listener of listeners) listener({ thermal_state: value });
	};
	return { created, subscribed, closed, sendThermal, loadSdk };
}

/** Lets pending work run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Whether a promise has settled, without waiting for it longer than pending work takes. */
async function state(promise: Promise<void>): Promise<'pending' | 'ready' | 'error'> {
	const pending = Symbol('pending');
	const settled = promise.then(
		() => 'ready' as const,
		() => 'error' as const,
	);
	await settle();
	return Promise.race([settled, Promise.resolve(pending)]).then((value) =>
		value === pending ? 'pending' : value,
	);
}

function readyOf(options: DiscordOptions): Promise<void> {
	const { lifecycle } = createDiscordPlatform(options);
	if (!lifecycle.available) throw new Error('the Discord lifecycle should be available');
	return lifecycle.ready();
}

describe('createDiscordPlatform', () => {
	it('returns at once, while the SDK’s ready() never resolves', async () => {
		const { loadSdk, created } = fakeSdk(() => new Promise(() => {}));
		const platform = createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk });
		expect(platform.id).toBe('discord');
		expect(platform.lifecycle.available).toBe(true);
		const ready = platform.lifecycle.available ? platform.lifecycle.ready() : Promise.reject();
		expect(await state(ready)).toBe('pending');
		expect(created).toEqual(['123']);
	});

	it('is ready once the SDK is', async () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		expect(await state(readyOf({ clientId: '123', query: QUERY, loadSdk }))).toBe('ready');
	});

	it('gives the same ready promise on every call', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const { lifecycle } = createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk });
		expect(lifecycle.available && lifecycle.ready()).toBe(lifecycle.available && lifecycle.ready());
	});

	it('fails to get ready when the SDK can’t load', async () => {
		const loadSdk = () => Promise.reject(new Error('chunk failed'));
		await expect(readyOf({ clientId: '123', query: QUERY, loadSdk })).rejects.toThrow(
			'chunk failed',
		);
	});

	it('fails to get ready when the SDK can’t start, as without its query parameters', async () => {
		const loadSdk = async () => ({
			DiscordSDK: class {
				constructor() {
					throw new Error('frame_id query param is not defined');
				}
				ready = () => Promise.resolve();
				subscribe = () => Promise.resolve();
				close = () => {};
			},
			RPCCloseCodes: CLOSE_CODES,
		});
		await expect(readyOf({ clientId: '123', query: QUERY, loadSdk })).rejects.toThrow('frame_id');
	});

	it('fails to get ready, without loading the SDK, when the build has no client id', async () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		for (const clientId of [undefined, '']) {
			await expect(readyOf({ clientId, query: QUERY, loadSdk })).rejects.toThrow('client id');
		}
		expect(loadSdk).not.toHaveBeenCalled();
	});

	// Vitest fails the whole run on an unhandled rejection, which this would be.
	it('leaves no unhandled rejection when nobody asks whether it’s ready', async () => {
		createDiscordPlatform({ clientId: undefined, query: QUERY });
		await new Promise((resolve) => setTimeout(resolve, 10));
	});

	it('reports the kind of device Discord names in the query', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const deviceFor = (platform: string | undefined) => {
			const query = new URLSearchParams({ frame_id: 'frame', instance_id: 'instance' });
			if (platform !== undefined) query.set('platform', platform);
			return createDiscordPlatform({ clientId: '123', query, loadSdk }).device;
		};
		expect(deviceFor('desktop')).toBe('desktop');
		expect(deviceFor('mobile')).toBe('mobile');
		expect(deviceFor('tv')).toBeUndefined();
		expect(deviceFor(undefined)).toBeUndefined();
	});

	it('reports no locale before sign-in', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const platform = createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk });
		expect(platform.locale).toBeUndefined();
	});

	// Tests run without a window, as a device whose storage can't be reached.
	it('keeps no session where the device can’t store it, without throwing', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const { identity } = createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk });
		if (!identity.available) throw new Error('the Discord identity should be available');
		expect(identity.saveSession('a.b.c')).toBe(false);
		expect(identity.savedSession()).toBeUndefined();
		identity.forgetSession();
	});

	it('offers no entry: the Activity signs the player in by itself', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const { identity } = createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk });
		expect(identity).toMatchObject({ available: true, entry: { available: false } });
	});
});

describe('the Discord platform’s thermal state', () => {
	/** The states that `platform` calls a subscriber with, as they come. */
	function statesOf(platform: Platform): (ThermalState | undefined)[] {
		if (!platform.thermal.available)
			throw new Error('the Discord thermal state should be available');
		const states: (ThermalState | undefined)[] = [];
		platform.thermal.subscribe((state) => states.push(state));
		return states;
	}

	it('is unknown until Discord sends one', async () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const states = statesOf(createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk }));
		await settle();
		expect(states).toEqual([undefined]);
	});

	it('subscribes to Discord’s event once the SDK is ready, and not before', async () => {
		let becomeReady = () => {};
		const sdk = fakeSdk(
			() =>
				new Promise((resolve) => {
					becomeReady = resolve;
				}),
		);
		createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk: sdk.loadSdk });
		await settle();
		expect(sdk.subscribed).toEqual([]);
		becomeReady();
		await settle();
		expect(sdk.subscribed).toEqual(['THERMAL_STATE_UPDATE']);
	});

	it('reports each state Discord sends, an unknown one included', async () => {
		const sdk = fakeSdk(() => Promise.resolve());
		const states = statesOf(
			createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk: sdk.loadSdk }),
		);
		await settle();
		for (const value of [2, 3, -1, 0, 7, 1]) sdk.sendThermal(value);
		expect(states).toEqual([
			undefined,
			'serious',
			'critical',
			undefined,
			'nominal',
			undefined,
			'fair',
		]);
	});

	// Vitest fails the whole run on an unhandled rejection, which a failed subscription would be.
	it('stays unknown, and ready, when the subscription fails', async () => {
		const sdk = fakeSdk(
			() => Promise.resolve(),
			() => Promise.reject(new Error('not supported')),
		);
		const platform = createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk: sdk.loadSdk });
		const states = statesOf(platform);
		const ready = platform.lifecycle.available ? platform.lifecycle.ready() : Promise.reject();
		expect(await state(ready)).toBe('ready');
		await settle();
		expect(sdk.subscribed).toEqual(['THERMAL_STATE_UPDATE']);
		expect(states).toEqual([undefined]);
	});

	it('is ready while the subscription never answers', async () => {
		const sdk = fakeSdk(
			() => Promise.resolve(),
			() => new Promise(() => {}),
		);
		expect(await state(readyOf({ clientId: '123', query: QUERY, loadSdk: sdk.loadSdk }))).toBe(
			'ready',
		);
	});
});

describe('the Discord platform’s relaunch', () => {
	function relaunchOf(platform: Platform) {
		if (!platform.relaunch.available) throw new Error('the Discord relaunch should be available');
		return platform.relaunch;
	}

	it('offers closing the Activity, since a reload never gets Discord’s ready signal', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const relaunch = relaunchOf(createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk }));
		expect(relaunch.label).toBe('newVersion.closeActivity');
	});

	it('closes it normally, asking the player in their language to open it again', async () => {
		const sdk = fakeSdk(() => Promise.resolve());
		const platform = createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk: sdk.loadSdk });
		relaunchOf(platform).run(translator('es'));
		await settle();
		expect(sdk.closed).toEqual([
			[CLOSE_CODES.CLOSE_NORMAL, translator('es')('newVersion.openAgain')],
		]);
	});

	it('closes it once the SDK is ready, when asked before', async () => {
		let becomeReady = () => {};
		const sdk = fakeSdk(
			() =>
				new Promise((resolve) => {
					becomeReady = resolve;
				}),
		);
		const platform = createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk: sdk.loadSdk });
		relaunchOf(platform).run(translator('en'));
		await settle();
		expect(sdk.closed).toEqual([]);
		becomeReady();
		await settle();
		expect(sdk.closed).toHaveLength(1);
	});

	// Vitest fails the whole run on an unhandled rejection, which this would be.
	it('does nothing, and throws nothing, where the SDK never started', async () => {
		const relaunch = relaunchOf(createDiscordPlatform({ clientId: undefined, query: QUERY }));
		expect(() => relaunch.run(translator('en'))).not.toThrow();
		await settle();
	});
});
