import { describe, expect, it, vi } from 'vitest';
import { createDiscordPlatform, type DiscordOptions } from './platform';

const QUERY = new URLSearchParams({
	frame_id: 'frame',
	instance_id: 'instance',
	platform: 'mobile',
});

/** An SDK whose ready() settles as `ready` does, recording the client id it's created with. */
function fakeSdk(ready: () => Promise<void>) {
	const created: string[] = [];
	const loadSdk = vi.fn(async () => ({
		DiscordSDK: class {
			constructor(clientId: string) {
				created.push(clientId);
			}
			ready = ready;
		},
	}));
	return { created, loadSdk };
}

/** Whether a promise has settled, without waiting for it longer than pending work takes. */
async function state(promise: Promise<void>): Promise<'pending' | 'ready' | 'error'> {
	const pending = Symbol('pending');
	const settled = promise.then(
		() => 'ready' as const,
		() => 'error' as const,
	);
	await new Promise((resolve) => setTimeout(resolve, 0));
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
			},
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

	it('reports no locale and no identity before sign-in', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const platform = createDiscordPlatform({ clientId: '123', query: QUERY, loadSdk });
		expect(platform.locale).toBeUndefined();
		expect(platform.identity.available).toBe(false);
	});
});
