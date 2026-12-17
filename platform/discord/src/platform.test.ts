import {
	translator,
	type ImageToShare,
	type Platform,
	type ThermalState,
	type Timers,
} from '@partydita/core';
import { describe, expect, it, vi } from 'vitest';
import { createDiscordPlatform, READY_TIMEOUT_MS, type DiscordOptions } from './platform';

const QUERY = new URLSearchParams({
	frame_id: 'frame',
	instance_id: 'instance',
	platform: 'mobile',
});

/** A listener to one of the SDK's events, as the fake SDK keeps it. */
type Listener = (event: unknown) => unknown;

// The SDK's own codes, made up here so that a test sees which one is sent. The normal one is never
// sent, since Discord shows no message with it.
const CLOSE_CODES = { CLOSE_NORMAL: 1000, CLOSE_UNSUPPORTED: 1003 };

/** The SDK's event that lists who has the Activity's instance open, on every change. */
const PARTICIPANTS = 'ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE';

/** What Discord answers a command that needs the SDK authenticated, before it is. */
const NOT_AUTHENTICATED = { code: 4006, message: 'Not authenticated or invalid scope' };

/** A fake clock: its timers run only as `advance` moves it on, and never by themselves. */
function fakeClock() {
	let now = 0;
	let next = 1;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			const id = next++;
			due.set(id, { at: now + ms, run });
			return id;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	return {
		timers,
		/** Moves the clock on by `ms`, running each timer due by then. */
		advance(ms: number) {
			now += ms;
			for (const [id, timer] of [...due]) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
		/** How many timers wait to run. */
		pending: () => due.size,
	};
}

// A clock that never moves, for the tests the wait for Discord plays no part in.
const STILL = fakeClock().timers;

// The instance id the fake SDK reports, as the real one reads it from the page's query.
const INSTANCE_ID = 'i-1234567890-gc-123-456';

/** What Discord's share dialog answers as it closes. */
interface SharedLink {
	readonly success: boolean;
	readonly didCopyLink: boolean;
	readonly didSendMessage: boolean;
}

/**
 * An SDK whose ready() settles as `ready` does, whose subscribe() as `subscribe` does, whose
 * authorize() as `authorize` does, whose openInviteDialog() as `openInviteDialog` does, and whose
 * shareLink() as `shareLink` does, recording the client id it's created with, the events
 * subscribed to, each close() with its code and message, what each authorize() asked, each link
 * opened, each invite dialog opened and what each share dialog was given. `sendThermal` sends a
 * thermal state to its subscribers, as Discord does, and `sendParticipants` a list of the
 * instance's participants. Its authenticate() settles as `authenticate` does, its
 * openShareMomentDialog() as `openShareMomentDialog` does, recording each token and each address
 * they're given, and its getActivityInstanceConnectedParticipants() as `participants` does. As
 * Discord does, it refuses that list and the subscription to its event until authenticate() opens
 * the account.
 */
function fakeSdk(
	ready: () => Promise<void>,
	subscribe: () => Promise<unknown> = () => Promise.resolve(),
	authorize: () => Promise<{ code: string }> = () => Promise.resolve({ code: 'the-code' }),
	openInviteDialog: () => Promise<unknown> = () => Promise.resolve(null),
	shareLink: () => Promise<SharedLink> = () =>
		Promise.resolve({ success: true, didCopyLink: false, didSendMessage: true }),
	{
		authenticate = () => Promise.resolve({ access_token: 'discord-token' }),
		openShareMomentDialog = () => Promise.resolve(null),
		participants = () => Promise.resolve({ participants: [{ id: 'me' }] }),
	}: {
		readonly authenticate?: () => Promise<unknown>;
		readonly openShareMomentDialog?: () => Promise<unknown>;
		readonly participants?: () => Promise<{ readonly participants: unknown }>;
	} = {},
) {
	const created: string[] = [];
	const subscribed: string[] = [];
	const closed: [number, string][] = [];
	const authorized: unknown[] = [];
	const opened: string[] = [];
	const shared: unknown[] = [];
	const authenticated: string[] = [];
	const moments: string[] = [];
	let invites = 0;
	let open = false;
	const listeners = new Map<string, Listener[]>();
	const loadSdk = vi.fn(async () => ({
		DiscordSDK: class {
			constructor(clientId: string) {
				created.push(clientId);
			}
			instanceId = INSTANCE_ID;
			ready = ready;
			subscribe = (event: string, listener: (event: never) => unknown) => {
				subscribed.push(event);
				if (event === PARTICIPANTS && !open) return Promise.reject(NOT_AUTHENTICATED);
				listeners.set(event, [...(listeners.get(event) ?? []), listener as Listener]);
				return subscribe();
			};
			close = (code: number, message: string) => {
				closed.push([code, message]);
			};
			commands = {
				authorize: (args: unknown) => {
					authorized.push(args);
					return authorize();
				},
				openExternalLink: ({ url }: { url: string }) => {
					opened.push(url);
					return Promise.resolve({ opened: true });
				},
				openInviteDialog: () => {
					invites += 1;
					return openInviteDialog();
				},
				shareLink: (args: unknown) => {
					shared.push(args);
					return shareLink();
				},
				authenticate: async ({ access_token }: { access_token: string }) => {
					authenticated.push(access_token);
					const answer = await authenticate();
					open = true;
					return answer;
				},
				openShareMomentDialog: ({ mediaUrl }: { mediaUrl: string }) => {
					moments.push(mediaUrl);
					return openShareMomentDialog();
				},
				getActivityInstanceConnectedParticipants: () =>
					open ? participants() : Promise.reject(NOT_AUTHENTICATED),
			};
		},
		RPCCloseCodes: CLOSE_CODES,
	}));
	const send = (event: string, payload: unknown) => {
		for (const listener of listeners.get(event) ?? []) listener(payload);
	};
	const sendThermal = (value: unknown) => send('THERMAL_STATE_UPDATE', { thermal_state: value });
	const sendParticipants = (list: unknown) => send(PARTICIPANTS, { participants: list });
	return {
		created,
		subscribed,
		closed,
		authorized,
		opened,
		invites: () => invites,
		shared,
		authenticated,
		moments,
		sendThermal,
		sendParticipants,
		loadSdk,
	};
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

function readyOf(options: Omit<DiscordOptions, 'timers'>, timers = STILL): Promise<void> {
	const { lifecycle } = createDiscordPlatform({ ...options, timers });
	if (!lifecycle.available) throw new Error('the Discord lifecycle should be available');
	return lifecycle.ready();
}

describe('createDiscordPlatform', () => {
	it('returns at once, while the SDK’s ready() never resolves', async () => {
		const { loadSdk, created } = fakeSdk(() => new Promise(() => {}));
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk,
		});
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
		const { lifecycle } = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk,
		});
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
				instanceId = INSTANCE_ID;
				ready = () => Promise.resolve();
				subscribe = () => Promise.resolve();
				close = () => {};
				commands = {
					authorize: () => Promise.resolve({ code: 'the-code' }),
					openExternalLink: () => Promise.resolve(),
					openInviteDialog: () => Promise.resolve(null),
					shareLink: () => Promise.resolve({ success: false }),
					authenticate: () => Promise.resolve({}),
					openShareMomentDialog: () => Promise.resolve(null),
					getActivityInstanceConnectedParticipants: () => Promise.resolve({ participants: [] }),
				};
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
		createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY });
		await new Promise((resolve) => setTimeout(resolve, 10));
	});

	it('reports the kind of device Discord names in the query', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const deviceFor = (platform: string | undefined) => {
			const query = new URLSearchParams({ frame_id: 'frame', instance_id: 'instance' });
			if (platform !== undefined) query.set('platform', platform);
			return createDiscordPlatform({ timers: STILL, clientId: '123', query, loadSdk }).device;
		};
		expect(deviceFor('desktop')).toBe('desktop');
		expect(deviceFor('mobile')).toBe('mobile');
		expect(deviceFor('tv')).toBeUndefined();
		expect(deviceFor(undefined)).toBeUndefined();
	});

	it('reports the server’s channel Discord names in the query, only where both ids are there', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const channelFor = (ids: { readonly guild_id?: string; readonly channel_id?: string }) => {
			const query = new URLSearchParams({ ...Object.fromEntries(QUERY), ...ids });
			return createDiscordPlatform({ timers: STILL, clientId: '123', query, loadSdk })
				.activityChannel;
		};
		expect(
			channelFor({ guild_id: '1100000000000000001', channel_id: '1200000000000000002' }),
		).toEqual({ guildId: '1100000000000000001', channelId: '1200000000000000002' });
		// A DM or a group DM: a channel, and no server.
		expect(channelFor({ channel_id: '1200000000000000002' })).toBeUndefined();
		expect(channelFor({ guild_id: '1100000000000000001' })).toBeUndefined();
		expect(channelFor({})).toBeUndefined();
		for (const odd of ['', 'undefined', 'null', '12 3', '-1']) {
			expect(channelFor({ guild_id: odd, channel_id: '1200000000000000002' })).toBeUndefined();
			expect(channelFor({ guild_id: '1100000000000000001', channel_id: odd })).toBeUndefined();
		}
	});

	it('tells a room the player plays on Discord, on the kind of device Discord names', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const roomPlatformFor = (platform: string | undefined) => {
			const query = new URLSearchParams({ frame_id: 'frame', instance_id: 'instance' });
			if (platform !== undefined) query.set('platform', platform);
			return createDiscordPlatform({ timers: STILL, clientId: '123', query, loadSdk }).roomPlatform;
		};
		expect(roomPlatformFor('desktop')).toBe('discord-desktop');
		expect(roomPlatformFor('mobile')).toBe('discord-mobile');
		expect(roomPlatformFor('tv')).toBe('discord');
		expect(roomPlatformFor(undefined)).toBe('discord');
	});

	it('reads the source of the link that launched it from the launch’s custom id, cleaned', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const sourceFor = (customId: string | undefined) => {
			const query = new URLSearchParams(QUERY);
			if (customId !== undefined) query.set('custom_id', customId);
			return createDiscordPlatform({ timers: STILL, clientId: '123', query, loadSdk }).linkSource;
		};
		expect(sourceFor('streamer')).toBe('streamer');
		expect(sourceFor('Discord-Server')).toBe('discord-server');
		expect(sourceFor('a b/c')).toBe('abc');
		expect(sourceFor('')).toBeUndefined();
		expect(sourceFor(undefined)).toBeUndefined();
		// The web's parameter means nothing in the Activity, whose address Discord writes.
		const query = new URLSearchParams({ ...Object.fromEntries(QUERY), from: 'bio' });
		expect(
			createDiscordPlatform({ timers: STILL, clientId: '123', query, loadSdk }).linkSource,
		).toBeUndefined();
	});

	it('keeps the launch’s custom id in memory only, writing nothing to the page’s storage', () => {
		const written: string[] = [];
		const store = {
			getItem: () => null,
			setItem: (key: string) => void written.push(key),
			removeItem: () => {},
		};
		vi.stubGlobal('window', { localStorage: store, sessionStorage: store });
		try {
			const { loadSdk } = fakeSdk(() => Promise.resolve());
			const query = new URLSearchParams({ ...Object.fromEntries(QUERY), custom_id: 'streamer' });
			const platform = createDiscordPlatform({ timers: STILL, clientId: '123', query, loadSdk });
			expect(platform.linkSource).toBe('streamer');
			expect(written).toEqual([]);
		} finally {
			vi.unstubAllGlobals();
		}
	});

	// Its SDK reads Discord's locale only once authenticated with a token not every sign-in gives.
	it('reports no locale', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk,
		});
		expect(platform.locale).toBeUndefined();
	});

	// Tests run without a window, as a device whose storage can't be reached.
	it('keeps no session where the device can’t store it, without throwing', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const { identity } = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk,
		});
		if (!identity.available) throw new Error('the Discord identity should be available');
		expect(identity.saveSession('a.b.c')).toBe(false);
		expect(identity.savedSession()).toBeUndefined();
		identity.forgetSession();
	});

	it('offers no entry and no redirect: the Activity signs the player in by itself', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const { identity } = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk,
		});
		expect(identity).toMatchObject({
			available: true,
			entry: { available: false },
			redirect: { available: false },
		});
	});
});

describe('the Discord platform’s wait for Discord', () => {
	function lifecycleOf(platform: Platform) {
		if (!platform.lifecycle.available) throw new Error('the Discord lifecycle should be available');
		return platform.lifecycle;
	}

	it('stops waiting after 20 s on the clock where Discord never answers', async () => {
		const clock = fakeClock();
		const { loadSdk } = fakeSdk(() => new Promise(() => {}));
		const ready = readyOf({ clientId: '123', query: QUERY, loadSdk }, clock.timers);
		await settle();
		clock.advance(READY_TIMEOUT_MS - 1);
		expect(await state(ready)).toBe('pending');
		clock.advance(1);
		expect(await state(ready)).toBe('error');
		expect(READY_TIMEOUT_MS).toBe(20_000);
	});

	it('is ready, and stays so, once Discord answers within the wait', async () => {
		const clock = fakeClock();
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const ready = readyOf({ clientId: '123', query: QUERY, loadSdk }, clock.timers);
		expect(await state(ready)).toBe('ready');
		expect(clock.pending()).toBe(0);
		clock.advance(READY_TIMEOUT_MS);
		expect(await state(ready)).toBe('ready');
	});

	it('fails what waits for Discord too, as the sign-in, once it stops waiting', async () => {
		const clock = fakeClock();
		const sdk = fakeSdk(() => new Promise(() => {}));
		const { identity } = createDiscordPlatform({
			timers: clock.timers,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		if (!identity.available || !identity.signIn.available)
			throw new Error('the Discord sign-in should be available');
		const authorized = identity.signIn.authorize();
		authorized.catch(() => {});
		await settle();
		clock.advance(READY_TIMEOUT_MS);
		await expect(authorized).rejects.toThrow();
		expect(sdk.authorized).toEqual([]);
	});

	it('offers closing the Activity where it never got ready, to open it again', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const { failure } = lifecycleOf(
			createDiscordPlatform({ timers: STILL, clientId: '123', query: QUERY, loadSdk }),
		);
		expect(failure.hint).toBe('platformFailed.reopen');
		expect(failure.label).toBe('newVersion.closeActivity');
	});

	it.each(['en', 'es'] as const)(
		'closes it once it stopped waiting, with a code that shows its message (%s)',
		async (locale) => {
			const clock = fakeClock();
			const sdk = fakeSdk(() => new Promise(() => {}));
			const platform = createDiscordPlatform({
				timers: clock.timers,
				clientId: '123',
				query: QUERY,
				loadSdk: sdk.loadSdk,
			});
			const lifecycle = lifecycleOf(platform);
			await settle();
			clock.advance(READY_TIMEOUT_MS);
			expect(await state(lifecycle.ready())).toBe('error');
			lifecycle.failure.run(translator(locale));
			await settle();
			expect(sdk.closed).toEqual([
				[CLOSE_CODES.CLOSE_UNSUPPORTED, translator(locale)('platformFailed.closed')],
			]);
		},
	);

	// Vitest fails the whole run on an unhandled rejection, which this would be.
	it('closes nothing, and throws nothing, where the SDK never started', async () => {
		const { failure } = lifecycleOf(
			createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY }),
		);
		expect(() => failure.run(translator('en'))).not.toThrow();
		await settle();
	});
});

describe('the Discord platform’s sign-in', () => {
	function authorizeOf(platform: Platform) {
		const { identity } = platform;
		if (!identity.available || !identity.signIn.available)
			throw new Error('the Discord sign-in should be available');
		return identity.signIn.authorize();
	}

	it('asks Discord for a code with the identify scope only, not asking a player again', async () => {
		const sdk = fakeSdk(() => Promise.resolve());
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		await expect(authorizeOf(platform)).resolves.toEqual({ kind: 'code', code: 'the-code' });
		expect(sdk.authorized).toEqual([
			{ client_id: '123', response_type: 'code', prompt: 'none', scope: ['identify'] },
		]);
	});

	it('asks once the SDK is ready, and not before', async () => {
		let becomeReady = () => {};
		const sdk = fakeSdk(
			() =>
				new Promise((resolve) => {
					becomeReady = resolve;
				}),
		);
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		const authorized = authorizeOf(platform);
		await settle();
		expect(sdk.authorized).toEqual([]);
		becomeReady();
		await expect(authorized).resolves.toEqual({ kind: 'code', code: 'the-code' });
	});

	// Discord answers its OAuth2 error, 5000, when the player says no in its dialog.
	it('says the player declined when Discord answers its OAuth2 error', async () => {
		const sdk = fakeSdk(
			() => Promise.resolve(),
			undefined,
			() => Promise.reject({ code: 5000, message: 'access_denied' }),
		);
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		await expect(authorizeOf(platform)).resolves.toEqual({ kind: 'declined' });
	});

	it('fails as Discord does for any other failure', async () => {
		const failure = { code: 4009, message: 'Invalid token' };
		const sdk = fakeSdk(
			() => Promise.resolve(),
			undefined,
			() => Promise.reject(failure),
		);
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		await expect(authorizeOf(platform)).rejects.toBe(failure);
	});

	it('fails where the SDK never started', async () => {
		const platform = createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY });
		await expect(authorizeOf(platform)).rejects.toThrow('client id');
	});
});

describe('the Discord platform’s external links', () => {
	function linksOf(platform: Platform) {
		if (!platform.externalLinks.available)
			throw new Error('the Discord external links should be available');
		return platform.externalLinks;
	}

	it('opens a link through Discord, once the SDK is ready', async () => {
		let becomeReady = () => {};
		const sdk = fakeSdk(
			() =>
				new Promise((resolve) => {
					becomeReady = resolve;
				}),
		);
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		linksOf(platform).open('https://example.com/terms?lang=es');
		await settle();
		expect(sdk.opened).toEqual([]);
		becomeReady();
		await settle();
		expect(sdk.opened).toEqual(['https://example.com/terms?lang=es']);
	});

	// Vitest fails the whole run on an unhandled rejection, which this would be.
	it('does nothing, and throws nothing, where the SDK never started', async () => {
		const links = linksOf(
			createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY }),
		);
		expect(() => links.open('https://example.com/terms')).not.toThrow();
		await settle();
	});
});

describe('the Discord platform’s Activity room', () => {
	function instanceIdOf(platform: Platform) {
		if (!platform.activityRoom.available)
			throw new Error('the Discord Activity room should be available');
		return platform.activityRoom.instanceId();
	}

	it('reports the instance’s id that the SDK reads, once the SDK is ready', async () => {
		let becomeReady = () => {};
		const sdk = fakeSdk(
			() =>
				new Promise((resolve) => {
					becomeReady = resolve;
				}),
		);
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		const instanceId = instanceIdOf(platform);
		expect(await state(instanceId.then(() => {}))).toBe('pending');
		becomeReady();
		await expect(instanceId).resolves.toBe(INSTANCE_ID);
	});

	it('fails where the SDK never started', async () => {
		const platform = createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY });
		await expect(instanceIdOf(platform)).rejects.toThrow('client id');
	});
});

describe('the Discord platform’s invite', () => {
	const ROOM = {
		code: 'ABCD',
		link: 'https://partydita.test/?room=ABCD&lang=en',
		message: 'Join my room: ABCD',
	};

	function inviteOf(platform: Platform) {
		if (!platform.invite.available) throw new Error('the Discord invite should be available');
		return platform.invite;
	}

	it('opens Discord’s invite dialog, once the SDK is ready, and nothing else', async () => {
		let becomeReady = () => {};
		const sdk = fakeSdk(
			() =>
				new Promise((resolve) => {
					becomeReady = resolve;
				}),
		);
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		const invited = inviteOf(platform).toRoom(ROOM);
		await settle();
		expect(sdk.invites()).toBe(0);
		becomeReady();
		await expect(invited).resolves.toBe('dialog');
		expect(sdk.invites()).toBe(1);
		// Discord writes its own invite: the room's line goes through no share dialog.
		expect(sdk.shared).toEqual([]);
	});

	// Discord refuses it in a DM or a group DM, and without the permission to invite to the channel.
	it('fails, without rejecting, when Discord refuses the dialog', async () => {
		for (const refusal of [
			{ code: 4005, message: 'Invalid channel' },
			{ code: 4006, message: 'Invalid permissions' },
		]) {
			const sdk = fakeSdk(
				() => Promise.resolve(),
				undefined,
				undefined,
				() => Promise.reject(refusal),
			);
			const platform = createDiscordPlatform({
				timers: STILL,
				clientId: '123',
				query: QUERY,
				loadSdk: sdk.loadSdk,
			});
			await expect(inviteOf(platform).toRoom(ROOM)).resolves.toBe('failed');
		}
	});

	it('fails, without rejecting, where the SDK never started', async () => {
		const platform = createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY });
		await expect(inviteOf(platform).toRoom(ROOM)).resolves.toBe('failed');
	});

	// The room's link opens it in a browser, out of the Activity, where Discord's invite brings
	// friends into it.
	it('offers no copy of the room’s link beside Discord’s own invite', () => {
		const platform = createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY });
		expect(inviteOf(platform).linkCopy).toEqual({ available: false });
	});
});

describe('the Discord platform’s text share', () => {
	const TEXT = 'Partydita · 4/5\nhttps://partydita.test/today/14';

	function textShareOf(platform: Platform) {
		if (!platform.textShare.available)
			throw new Error('the Discord text share should be available');
		return platform.textShare;
	}

	it('says “Share on Discord”, and that Discord didn’t open it in its own words', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const share = textShareOf(
			createDiscordPlatform({ timers: STILL, clientId: '123', query: QUERY, loadSdk }),
		);
		expect(share.label).toBe('share.onDiscord');
		expect(share.failure).toBe('share.discordFailed');
	});

	it('opens Discord’s share dialog with the text as its message, once the SDK is ready', async () => {
		let becomeReady = () => {};
		const sdk = fakeSdk(
			() =>
				new Promise((resolve) => {
					becomeReady = resolve;
				}),
		);
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		const shared = textShareOf(platform).share(TEXT);
		await settle();
		expect(sdk.shared).toEqual([]);
		becomeReady();
		await expect(shared).resolves.toBe('dialog');
		expect(sdk.shared).toEqual([{ message: TEXT }]);
	});

	// The dialog needs no scope: the only one the app ever asks for stays `identify`, at sign-in.
	it('asks Discord for no authorization, and so for no new scope', async () => {
		const sdk = fakeSdk(() => Promise.resolve());
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		await textShareOf(platform).share(TEXT);
		expect(sdk.authorized).toEqual([]);
		expect(sdk.shared).toEqual([{ message: TEXT }]);
	});

	it('says cancelled when the player closes Discord’s dialog without sharing', async () => {
		const sdk = fakeSdk(
			() => Promise.resolve(),
			undefined,
			undefined,
			undefined,
			() => Promise.resolve({ success: false, didCopyLink: false, didSendMessage: false }),
		);
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		await expect(textShareOf(platform).share(TEXT)).resolves.toBe('cancelled');
	});

	it('fails, without rejecting, when Discord refuses the dialog', async () => {
		const sdk = fakeSdk(
			() => Promise.resolve(),
			undefined,
			undefined,
			undefined,
			() => Promise.reject({ code: 4000, message: 'Invalid command' }),
		);
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		await expect(textShareOf(platform).share(TEXT)).resolves.toBe('failed');
	});

	it('fails, without rejecting, where the SDK never started', async () => {
		const platform = createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY });
		await expect(textShareOf(platform).share(TEXT)).resolves.toBe('failed');
	});

	it('logs nothing, whether Discord shares it or not', async () => {
		const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		try {
			for (const shareLink of [
				() => Promise.resolve({ success: true, didCopyLink: true, didSendMessage: false }),
				() => Promise.resolve({ success: false, didCopyLink: false, didSendMessage: false }),
				() => Promise.reject({ code: 4000, message: 'Invalid command' }),
			]) {
				const sdk = fakeSdk(() => Promise.resolve(), undefined, undefined, undefined, shareLink);
				const platform = createDiscordPlatform({
					timers: STILL,
					clientId: '123',
					query: QUERY,
					loadSdk: sdk.loadSdk,
				});
				await textShareOf(platform).share(TEXT);
			}
			await textShareOf(
				createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY }),
			).share(TEXT);
			for (const log of logs) expect(log).not.toHaveBeenCalled();
		} finally {
			vi.restoreAllMocks();
		}
	});
});

describe('the Discord platform’s clipboard', () => {
	// Tests run without a window: the page is read only once a copy is asked for.
	it('copies, the older command first', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk,
		});
		expect(platform.clipboard).toMatchObject({ available: true });
	});
});

describe('the Discord platform’s image share and the player’s account', () => {
	const DESKTOP = new URLSearchParams({
		frame_id: 'frame',
		instance_id: 'instance',
		platform: 'desktop',
	});
	const IMAGE: ImageToShare = {
		png: new Blob(['png'], { type: 'image/png' }),
		name: 'partydita-awards.png',
		text: 'Play free at partydita.com',
	};
	const MEDIA = 'https://cdn.discordapp.com/ephemeral-attachments/1/2/partydita-awards.png';

	/** A fake Discord API that answers each upload as `answer` does, recording each request. */
	function fakeApi(
		answer: () => Promise<Response> = async () =>
			new Response(JSON.stringify({ attachment: { url: MEDIA } }), { status: 200 }),
	) {
		const requests: { readonly url: string; readonly init: RequestInit }[] = [];
		const fetch = async (url: string, init: RequestInit) => {
			requests.push({ url, init });
			return answer();
		};
		return { fetch, requests };
	}

	function onComputer(sdk = fakeSdk(() => Promise.resolve()), api = fakeApi()) {
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: DESKTOP,
			loadSdk: sdk.loadSdk,
			fetch: api.fetch,
		});
		const { identity, imageShare } = platform;
		if (!identity.available || !identity.signIn.available || !identity.signIn.account.available)
			throw new Error('the Discord account should be available on a computer');
		if (!imageShare.available) throw new Error('the Discord image share should be available');
		return { platform, account: identity.signIn.account, imageShare, sdk, api };
	}

	it('shares no image on a phone, nor where Discord names no device, but opens the account there', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		for (const platform of [undefined, 'mobile']) {
			const query = new URLSearchParams({ frame_id: 'frame', instance_id: 'instance' });
			if (platform !== undefined) query.set('platform', platform);
			const { identity, imageShare } = createDiscordPlatform({
				timers: STILL,
				clientId: '123',
				query,
				loadSdk,
			});
			expect(imageShare, platform).toEqual({ available: false });
			expect(
				identity.available && identity.signIn.available && identity.signIn.account.available,
				platform,
			).toBe(true);
		}
	});

	it('says “Share on Discord” on a computer', () => {
		expect(onComputer().imageShare.label).toBe('share.onDiscord');
	});

	it('fails, without rejecting or calling Discord, before the account has a token', async () => {
		const { imageShare, sdk, api } = onComputer();
		await expect(imageShare.share(IMAGE)).resolves.toBe('failed');
		expect(sdk.authenticated).toEqual([]);
		expect(api.requests).toEqual([]);
		expect(sdk.moments).toEqual([]);
	});

	it('opens the account with the token once the SDK is ready, and shares through Discord’s dialog', async () => {
		let becomeReady = () => {};
		const sdk = fakeSdk(
			() =>
				new Promise((resolve) => {
					becomeReady = resolve;
				}),
		);
		const { account, imageShare, api } = onComputer(sdk);
		account.authenticate('discord-token');
		await settle();
		expect(sdk.authenticated).toEqual([]);
		becomeReady();
		await expect(imageShare.share(IMAGE)).resolves.toBe('shared');
		expect(sdk.authenticated).toEqual(['discord-token']);
		expect(api.requests).toHaveLength(1);
		expect(api.requests[0]?.url).toBe('https://discord.com/api/applications/123/attachment');
		expect(sdk.moments).toEqual([MEDIA]);
		// No new scope: the sign-in's `identify` is all the dialog needs.
		expect(sdk.authorized).toEqual([]);
	});

	it('keeps the account a token opened, and tries a later one only where Discord refused the first', async () => {
		const opened = onComputer();
		opened.account.authenticate('first-token');
		opened.account.authenticate('second-token');
		await expect(opened.imageShare.share(IMAGE)).resolves.toBe('shared');
		expect(opened.sdk.authenticated).toEqual(['first-token']);

		let refuse = true;
		const sdk = fakeSdk(() => Promise.resolve(), undefined, undefined, undefined, undefined, {
			authenticate: () =>
				refuse ? Promise.reject({ code: 4009, message: 'Invalid token' }) : Promise.resolve({}),
		});
		const refused = onComputer(sdk);
		refused.account.authenticate('first-token');
		await expect(refused.imageShare.share(IMAGE)).resolves.toBe('failed');
		expect(refused.api.requests).toEqual([]);
		refuse = false;
		refused.account.authenticate('second-token');
		await expect(refused.imageShare.share(IMAGE)).resolves.toBe('shared');
		expect(sdk.authenticated).toEqual(['first-token', 'second-token']);
	});

	it('fails, without rejecting, where the SDK never started', async () => {
		const api = fakeApi();
		const { identity, imageShare } = createDiscordPlatform({
			timers: STILL,
			clientId: undefined,
			query: DESKTOP,
			fetch: api.fetch,
		});
		if (!identity.available || !identity.signIn.available || !identity.signIn.account.available)
			throw new Error('the Discord account should be available on a computer');
		if (!imageShare.available) throw new Error('the Discord image share should be available');
		identity.signIn.account.authenticate('discord-token');
		await expect(imageShare.share(IMAGE)).resolves.toBe('failed');
		expect(api.requests).toEqual([]);
	});

	it('fails, without rejecting, when Discord refuses the dialog', async () => {
		const sdk = fakeSdk(() => Promise.resolve(), undefined, undefined, undefined, undefined, {
			openShareMomentDialog: () => Promise.reject({ code: 4000, message: 'Invalid command' }),
		});
		const { account, imageShare } = onComputer(sdk);
		account.authenticate('discord-token');
		await expect(imageShare.share(IMAGE)).resolves.toBe('failed');
	});

	it('logs nothing, the token included, whether it shares or not', async () => {
		const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		try {
			const refusing = fakeSdk(
				() => Promise.resolve(),
				undefined,
				undefined,
				undefined,
				undefined,
				{
					authenticate: () => Promise.reject({ code: 4009, message: 'Invalid token' }),
				},
			);
			const failing = fakeApi(() => Promise.reject(new TypeError('Failed to fetch')));
			for (const { account, imageShare } of [
				onComputer(),
				onComputer(refusing),
				onComputer(undefined, failing),
			]) {
				account.authenticate('discord-token');
				await imageShare.share(IMAGE);
			}
			for (const log of logs) expect(log).not.toHaveBeenCalled();
		} finally {
			vi.restoreAllMocks();
		}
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
		const states = statesOf(
			createDiscordPlatform({ timers: STILL, clientId: '123', query: QUERY, loadSdk }),
		);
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
		createDiscordPlatform({ timers: STILL, clientId: '123', query: QUERY, loadSdk: sdk.loadSdk });
		await settle();
		expect(sdk.subscribed).toEqual([]);
		becomeReady();
		await settle();
		expect(sdk.subscribed).toContain('THERMAL_STATE_UPDATE');
	});

	it('reports each state Discord sends, an unknown one included', async () => {
		const sdk = fakeSdk(() => Promise.resolve());
		const states = statesOf(
			createDiscordPlatform({ timers: STILL, clientId: '123', query: QUERY, loadSdk: sdk.loadSdk }),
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
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		const states = statesOf(platform);
		const ready = platform.lifecycle.available ? platform.lifecycle.ready() : Promise.reject();
		expect(await state(ready)).toBe('ready');
		await settle();
		expect(sdk.subscribed).toContain('THERMAL_STATE_UPDATE');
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

describe('the Discord platform’s count of who has the Activity open', () => {
	/** The counts that `platform` tells a follower, as they come. */
	function countsOf(platform: Platform): number[] {
		if (!platform.activityPeople.available)
			throw new Error('the Discord count of people should be available');
		const counts: number[] = [];
		platform.activityPeople.follow((count) => counts.push(count));
		return counts;
	}

	const platformOf = (sdk: ReturnType<typeof fakeSdk>, query = QUERY) =>
		createDiscordPlatform({ timers: STILL, clientId: '123', query, loadSdk: sdk.loadSdk });

	/** Hands `platform` the player's Discord token, as the app does once they're signed in. */
	function openAccount(platform: Platform, token = 'discord-token'): void {
		const { identity } = platform;
		if (!identity.available || !identity.signIn.available || !identity.signIn.account.available)
			throw new Error('the Discord account should be available');
		identity.signIn.account.authenticate(token);
	}

	it('asks Discord only once the account opens, on a phone and on a computer, with no new scope', async () => {
		for (const device of ['mobile', 'desktop']) {
			const sdk = fakeSdk(() => Promise.resolve());
			const query = new URLSearchParams({ frame_id: 'frame', instance_id: 'i', platform: device });
			const platform = platformOf(sdk, query);
			const counts = countsOf(platform);
			await settle();
			expect(sdk.subscribed, device).not.toContain(PARTICIPANTS);
			expect(counts, device).toEqual([]);
			openAccount(platform);
			await settle();
			expect(sdk.subscribed, device).toContain(PARTICIPANTS);
			expect(counts, device).toEqual([1]);
			expect(sdk.authorized, device).toEqual([]);
		}
	});

	it('waits for the SDK to be ready before opening the account, and asks Discord after', async () => {
		let becomeReady = () => {};
		const sdk = fakeSdk(
			() =>
				new Promise((resolve) => {
					becomeReady = resolve;
				}),
		);
		const platform = platformOf(sdk);
		const counts = countsOf(platform);
		openAccount(platform);
		await settle();
		expect(sdk.authenticated).toEqual([]);
		expect(sdk.subscribed).toEqual([]);
		becomeReady();
		await settle();
		expect(sdk.authenticated).toEqual(['discord-token']);
		expect(counts).toEqual([1]);
	});

	it('stays unknown where Discord refuses the token, and asks once a later one opens the account', async () => {
		let refuse = true;
		const sdk = fakeSdk(() => Promise.resolve(), undefined, undefined, undefined, undefined, {
			authenticate: () =>
				refuse ? Promise.reject({ code: 4009, message: 'Invalid token' }) : Promise.resolve({}),
		});
		const platform = platformOf(sdk);
		const counts = countsOf(platform);
		openAccount(platform, 'first-token');
		await settle();
		expect(sdk.subscribed).not.toContain(PARTICIPANTS);
		expect(counts).toEqual([]);
		refuse = false;
		openAccount(platform, 'second-token');
		await settle();
		expect(sdk.subscribed.filter((event) => event === PARTICIPANTS)).toHaveLength(1);
		expect(counts).toEqual([1]);
	});

	it('tells each change Discord sends, each person once', async () => {
		const sdk = fakeSdk(() => Promise.resolve());
		const platform = platformOf(sdk);
		const counts = countsOf(platform);
		openAccount(platform);
		await settle();
		sdk.sendParticipants([{ id: 'me' }, { id: 'ana' }]);
		sdk.sendParticipants([{ id: 'me' }, { id: 'ana' }, { id: 'ana' }]);
		sdk.sendParticipants([{ id: 'me' }]);
		expect(counts).toEqual([1, 2, 1]);
	});

	it('drops Discord’s answer where its event already sent a newer list', async () => {
		let answer: (found: { participants: unknown }) => void = () => {};
		const sdk = fakeSdk(() => Promise.resolve(), undefined, undefined, undefined, undefined, {
			participants: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		});
		const platform = platformOf(sdk);
		const counts = countsOf(platform);
		openAccount(platform);
		await settle();
		sdk.sendParticipants([{ id: 'me' }, { id: 'ana' }]);
		answer({ participants: [{ id: 'me' }] });
		await settle();
		expect(counts).toEqual([2]);
	});

	// An answer alone, never followed by a change, would go stale.
	it('stays unknown, and ready, when the subscription fails', async () => {
		const sdk = fakeSdk(
			() => Promise.resolve(),
			() => Promise.reject(new Error('not supported')),
		);
		const platform = platformOf(sdk);
		const counts = countsOf(platform);
		openAccount(platform);
		const ready = platform.lifecycle.available ? platform.lifecycle.ready() : Promise.reject();
		expect(await state(ready)).toBe('ready');
		await settle();
		expect(counts).toEqual([]);
	});

	it('stays unknown, and ready, when Discord refuses the list', async () => {
		const sdk = fakeSdk(() => Promise.resolve(), undefined, undefined, undefined, undefined, {
			participants: () => Promise.reject(new Error('not supported')),
		});
		const platform = platformOf(sdk);
		const counts = countsOf(platform);
		openAccount(platform);
		const ready = platform.lifecycle.available ? platform.lifecycle.ready() : Promise.reject();
		expect(await state(ready)).toBe('ready');
		await settle();
		expect(counts).toEqual([]);
	});
});

describe('the Discord platform’s relaunch', () => {
	function relaunchOf(platform: Platform) {
		if (!platform.relaunch.available) throw new Error('the Discord relaunch should be available');
		return platform.relaunch;
	}

	it('offers closing the Activity, since a reload never gets Discord’s ready signal', () => {
		const { loadSdk } = fakeSdk(() => Promise.resolve());
		const relaunch = relaunchOf(
			createDiscordPlatform({ timers: STILL, clientId: '123', query: QUERY, loadSdk }),
		);
		expect(relaunch.label).toBe('newVersion.closeActivity');
		expect(relaunch.missingGame).toBe('newVersion.missingGameReopen');
	});

	it.each(['en', 'es'] as const)(
		'closes it with a code that shows its message, asking the player to open it again (%s)',
		async (locale) => {
			const sdk = fakeSdk(() => Promise.resolve());
			const platform = createDiscordPlatform({
				timers: STILL,
				clientId: '123',
				query: QUERY,
				loadSdk: sdk.loadSdk,
			});
			relaunchOf(platform).run(translator(locale));
			await settle();
			expect(sdk.closed).toEqual([
				[CLOSE_CODES.CLOSE_UNSUPPORTED, translator(locale)('newVersion.openAgain')],
			]);
			expect(sdk.closed[0]?.[0]).not.toBe(CLOSE_CODES.CLOSE_NORMAL);
		},
	);

	// Discord takes the close straight from its frame, ready or not.
	it('closes it at once, before Discord says it’s ready', async () => {
		const sdk = fakeSdk(() => new Promise(() => {}));
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		relaunchOf(platform).run(translator('en'));
		await settle();
		expect(sdk.closed).toEqual([
			[CLOSE_CODES.CLOSE_UNSUPPORTED, translator('en')('newVersion.openAgain')],
		]);
	});

	// Vitest fails the whole run on an unhandled rejection, which this would be.
	it('does nothing, and throws nothing, where the SDK never started', async () => {
		const relaunch = relaunchOf(
			createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY }),
		);
		expect(() => relaunch.run(translator('en'))).not.toThrow();
		await settle();
	});
});

describe('the Discord platform’s close', () => {
	function closeOf(platform: Platform) {
		if (!platform.close.available) throw new Error('the Discord close should be available');
		return platform.close;
	}

	// The player chose to go, as from a room they play in on another device: nothing to tell them.
	it('closes the Activity with the normal code, which shows the player no message', async () => {
		const sdk = fakeSdk(() => Promise.resolve());
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		closeOf(platform).run();
		await settle();
		expect(sdk.closed).toEqual([[CLOSE_CODES.CLOSE_NORMAL, '']]);
	});

	it('closes it at once, before Discord says it’s ready', async () => {
		const sdk = fakeSdk(() => new Promise(() => {}));
		const platform = createDiscordPlatform({
			timers: STILL,
			clientId: '123',
			query: QUERY,
			loadSdk: sdk.loadSdk,
		});
		closeOf(platform).run();
		await settle();
		expect(sdk.closed).toEqual([[CLOSE_CODES.CLOSE_NORMAL, '']]);
	});

	// Vitest fails the whole run on an unhandled rejection, which this would be.
	it('does nothing, and throws nothing, where the SDK never started', async () => {
		const close = closeOf(
			createDiscordPlatform({ timers: STILL, clientId: undefined, query: QUERY }),
		);
		expect(() => close.run()).not.toThrow();
		await settle();
	});
});
