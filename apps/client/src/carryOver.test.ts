import {
	createApiClient,
	createSession,
	identityStorage,
	LOCALES,
	preferenceStorage,
	savedLocale,
	UNAVAILABLE,
	type ErasableStore,
	type Fetch,
	type Platform,
} from '@partydita/core';
import { signInAsGuest } from '@partydita/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eraseAccount } from './account';
import { carryPreviousOver } from './carryOver';
import {
	cardToShow,
	COMMUNITY_CARDS,
	createCommunityCards,
	type CommunityCard,
	type CommunityCards,
} from './communityCards';
import { showsEntry } from './entry';
import { savedVolume } from './sound/volume';
import { createStreamerMode } from './streamerMode';

// Made-up values only: no token here was ever issued.
function base64url(text: string): string {
	return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let issued = 0;

/** A new made-up session token for the player `id`, unlike any other. */
function madeUpToken(id: string): string {
	issued += 1;
	const claims = { aud: 'session', sub: id, name: 'Luna', kind: 'guest', exp: 1_800_000_000 };
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(claims))}.bWFkZS11cA${issued}`;
}

const PLAYER = 'p-1';

/** The previous client's session as it kept it: its object, JSON in a JSON string. */
const previousSession = (token: string): string =>
	JSON.stringify(JSON.stringify({ token, user: { id: PLAYER, name: 'Luna' } }));

/** The device's storage, as a page's localStorage that outlives the page. */
function deviceStore(items: Record<string, string> = {}) {
	const kept = new Map(Object.entries(items));
	const store: ErasableStore = {
		getItem: (key) => kept.get(key) ?? null,
		setItem: (key, value) => void kept.set(key, value),
		removeItem: (key) => void kept.delete(key),
	};
	return { kept, store };
}

interface Answer {
	readonly status: number;
	readonly body?: unknown;
}

/** A server that answers each path with `answers[path]`, recording the session each call sent. */
function fakeServer(answers: Record<string, (session: string | undefined) => Answer>) {
	const calls: { readonly path: string; readonly session: string | undefined }[] = [];
	const fetch: Fetch = async (path, request) => {
		const session = request.headers.Authorization?.replace(/^Bearer /, '');
		calls.push({ path, session });
		const { status, body } = answers[path]?.(session) ?? { status: 599 };
		return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
	};
	return { calls, fetch };
}

const user = (id: string) => ({
	id,
	name: 'Luna',
	kind: 'guest',
	avatar: null,
	character: null,
	level: 1,
});

/** A server that renews any session it's sent, for the player it names. */
const alive = () =>
	fakeServer({
		'/api/auth/refresh': () => ({
			status: 200,
			body: { session: madeUpToken(PLAYER), user: user(PLAYER) },
		}),
		'/api/auth/guest': () => ({
			status: 200,
			body: { session: madeUpToken('p-2'), user: user('p-2') },
		}),
		'/api/account/delete': () => ({ status: 204 }),
	});

/** A start of the page on the device: the carry-over, then everything that reads the storage. */
function startPage(store: ErasableStore | null, server = alive()) {
	carryPreviousOver(() => store);
	const identity: Platform['identity'] = {
		available: true,
		...identityStorage(() => store),
		entry: { available: true },
		signIn: UNAVAILABLE,
		redirect: UNAVAILABLE,
	};
	const storage = preferenceStorage(() => store);
	return {
		server,
		identity,
		session: createSession({ api: createApiClient(server.fetch), identity }),
		locale: savedLocale(storage, LOCALES),
		volume: savedVolume(storage),
		streamerMode: createStreamerMode(storage).on,
		cards: shownCards(createCommunityCards(storage)),
	};
}

/** The community cards that would show, each in a room where it's due. */
function shownCards(cards: CommunityCards): readonly CommunityCard[] {
	let shown: readonly CommunityCard[] = [];
	cards.subscribe((state) => {
		shown = COMMUNITY_CARDS.filter((card) => cardToShow([card], 'room-1', state) !== undefined);
	})();
	return shown;
}

/** What a start on a device that kept `items` reads. */
const startWith = (items: Record<string, string>) => startPage(deviceStore(items).store);

const PREVIOUS_SESSION = 'flutter.party.session';
const SESSION = 'partydita:session';

// Every way a value read could be said, which no test expects the carry-over to use.
const CONSOLE = ['log', 'info', 'warn', 'error', 'debug', 'trace'] as const;

beforeEach(() => {
	for (const method of CONSOLE) vi.spyOn(console, method);
});

afterEach(() => {
	for (const method of CONSOLE) expect(console[method]).not.toHaveBeenCalled();
	vi.restoreAllMocks();
});

describe('carrying the previous client’s data over', () => {
	it('starts signed in as the previous client’s player, after the usual renewal', async () => {
		const token = madeUpToken(PLAYER);
		const device = deviceStore({ [PREVIOUS_SESSION]: previousSession(token) });
		const page = startPage(device.store);
		expect(page.session.state?.user.id).toBe(PLAYER);
		expect(await page.session.start()).toBe(true);
		expect(page.server.calls).toEqual([{ path: '/api/auth/refresh', session: token }]);
		expect(page.session.state?.user.id).toBe(PLAYER);
		expect(device.kept.get(SESSION)).not.toBe(token);
		// The previous client's data stays where it was.
		expect(device.kept.get(PREVIOUS_SESSION)).toBe(previousSession(token));
	});

	it('ends a dead session on the entry, as any dead session does', async () => {
		const device = deviceStore({ [PREVIOUS_SESSION]: previousSession(madeUpToken(PLAYER)) });
		const dead = fakeServer({
			'/api/auth/refresh': () => ({ status: 401, body: { error: 'session_expired' } }),
		});
		const page = startPage(device.store, dead);
		expect(await page.session.start()).toBe(false);
		expect(page.session.state).toBeNull();
		expect(showsEntry(page.identity, page.session.state)).toBe(true);
		expect(device.kept.has(SESSION)).toBe(false);
	});

	it('starts in the language the previous client had', () => {
		expect(startWith({ 'flutter.party.locale': '"es"' }).locale).toBe('es');
		expect(startWith({ 'flutter.party.locale': '"en"' }).locale).toBe('en');
		for (const value of ['"fr"', 'es', '7']) {
			expect(startWith({ 'flutter.party.locale': value }).locale).toBeUndefined();
		}
	});

	it('starts at the volume level nearest the previous client’s', () => {
		const volumeAt = (items: Record<string, string>) => startWith(items).volume;
		const at = (volume: string) => volumeAt({ 'flutter.party.sound.volume': volume });
		expect(at('0')).toBe('off');
		expect(volumeAt({ 'flutter.party.sound.muted': 'true' })).toBe('off');
		expect(
			volumeAt({ 'flutter.party.sound.muted': 'true', 'flutter.party.sound.volume': '1' }),
		).toBe('off');
		expect(at('0.01')).toBe('veryLow');
		expect(at('0.15')).toBe('veryLow');
		// Halfway between two levels goes to the quieter.
		expect(at('0.25')).toBe('veryLow');
		expect(at('0.3')).toBe('low');
		expect(at('0.35')).toBe('low');
		expect(at('0.475')).toBe('low');
		expect(at('0.5')).toBe('medium');
		expect(at('0.6')).toBe('medium');
		expect(at('0.8')).toBe('medium');
		expect(at('0.81')).toBe('high');
		expect(at('1')).toBe('high');
		// Nothing kept, or nothing it can read: this client's default, as before.
		const before = startWith({}).volume;
		for (const items of [
			{},
			{ 'flutter.party.sound.volume': 'loud' },
			{ 'flutter.party.sound.volume': '"0.6"' },
			{ 'flutter.party.sound.muted': 'false' },
		]) {
			expect(volumeAt(items)).toBe(before);
		}
	});

	it('starts in streamer mode wherever the previous client had it on', () => {
		for (const value of ['"on"', '"left"', '"right"', 'not json']) {
			expect(startWith({ 'flutter.party.streamer': value }).streamerMode).toBe(true);
		}
		expect(startWith({}).streamerMode).toBe(false);
	});

	it('keeps the community cards the previous client closed closed', () => {
		const closed = (value: string) => startWith({ 'flutter.party.community.closed': value }).cards;
		expect(closed('["lfg"]')).toEqual(['night']);
		expect(closed('["night"]')).toEqual(['waiting']);
		expect(closed('["night","lfg"]')).toEqual([]);
		for (const value of ['[]', '["daily"]', 'lfg', 'null']) {
			expect(closed(value)).toEqual(['night', 'waiting']);
		}
		expect(startWith({}).cards).toEqual(['night', 'waiting']);
	});

	it('overwrites nothing this client already kept', () => {
		const mine = madeUpToken('p-2');
		const page = startWith({
			[SESSION]: mine,
			'partydita.locale': 'en',
			'partydita.volume': 'high',
			'partydita.streamerMode': 'off',
			[PREVIOUS_SESSION]: previousSession(madeUpToken(PLAYER)),
			'flutter.party.locale': '"es"',
			'flutter.party.sound.volume': '0',
			'flutter.party.streamer': '"on"',
		});
		expect(page.session.state?.user.id).toBe('p-2');
		expect(page.locale).toBe('en');
		expect(page.volume).toBe('high');
		expect(page.streamerMode).toBe(false);
	});

	it('stays logged out after a log out and a reload', async () => {
		const device = deviceStore({ [PREVIOUS_SESSION]: previousSession(madeUpToken(PLAYER)) });
		const first = startPage(device.store);
		expect(await first.session.start()).toBe(true);
		first.session.logOut();
		const reloaded = startPage(device.store);
		expect(reloaded.session.state).toBeNull();
		expect(await reloaded.session.start()).toBe(false);
		expect(reloaded.server.calls).toEqual([]);
	});

	describe('the previous client’s session, which this client forgets with its own', () => {
		const previous = {
			[PREVIOUS_SESSION]: previousSession(madeUpToken(PLAYER)),
			'flutter.party.locale': '"es"',
			'flutter.party.sound.volume': '0.6',
			'flutter.party.streamer': '"on"',
		};
		const rest = flutterItems(new Map(Object.entries(previous)), PREVIOUS_SESSION);

		/** The device after a start, a renewal, and `leave`. */
		async function after(leave: (page: ReturnType<typeof startPage>) => Promise<unknown>) {
			const device = deviceStore(previous);
			const page = startPage(device.store);
			await page.session.start();
			expect(Object.fromEntries(device.kept)).toMatchObject(previous);
			await leave(page);
			return { device, flutter: flutterItems(device.kept) };
		}

		it('goes on a log out', async () => {
			const { flutter } = await after(async ({ session }) => session.logOut());
			expect(flutter).toEqual(rest);
		});

		it('goes on a switch of account, which logs out first, and never comes back', async () => {
			const { device, flutter } = await after(async ({ session }) => {
				session.logOut();
				await session.replaceWith(signInAsGuest('Sol'));
			});
			expect(flutter).toEqual(rest);
			expect(startPage(device.store).session.state?.user.id).toBe('p-2');
		});

		it('goes once the account is deleted', async () => {
			const { flutter } = await after(async ({ session }) => {
				expect(await eraseAccount(session)).toEqual({ kind: 'ended' });
			});
			expect(flutter).toEqual(rest);
		});
	});

	it('starts as before on a storage that throws, or with none', () => {
		const before = startPage(deviceStore().store);
		const failing: ErasableStore = {
			getItem: () => {
				throw new Error('SecurityError');
			},
			setItem: () => {
				throw new Error('QuotaExceededError');
			},
			removeItem: () => {
				throw new Error('SecurityError');
			},
		};
		for (const store of [failing, null]) {
			const page = startPage(store);
			expect(page.session.state).toBeNull();
			expect(page.locale).toBe(before.locale);
			expect(page.volume).toBe(before.volume);
			expect(page.streamerMode).toBe(before.streamerMode);
		}
		expect(() =>
			carryPreviousOver(() => {
				throw new Error('SecurityError');
			}),
		).not.toThrow();
	});
});

/** The previous client's items, by key, but `left` out. */
function flutterItems(kept: Map<string, string>, left?: string): Record<string, string> {
	return Object.fromEntries(
		[...kept].filter(([key]) => key.startsWith('flutter.') && key !== left),
	);
}
