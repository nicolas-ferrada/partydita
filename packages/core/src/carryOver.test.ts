import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { carryOver, type CarryOverTargets } from './carryOver';
import type { ErasableStore } from './identity';

// Made-up values only: no token here was ever issued.
function base64url(text: string): string {
	return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const claims = { aud: 'session', sub: 'p-1', name: 'Luna', kind: 'guest', exp: 1_800_000_000 };
const TOKEN = `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(claims))}.bWFkZS11cA`;

/** The previous client's session as it kept it: its object, JSON in a JSON string. */
const previousSession = (session: unknown): string => JSON.stringify(JSON.stringify(session));

const TARGETS: CarryOverTargets = {
	volume: { key: 'sound', levels: { mute: 0, whisper: 0.15, soft: 0.35, mid: 0.6, full: 1 } },
	streamerMode: { key: 'streaming', on: 'yes' },
	// This client's own names for the cards it knows, as a list of its own.
	closedCards: {
		key: 'cards',
		value: (closed) => {
			const known = closed.filter((name) => name === 'lfg' || name === 'night');
			return known.length > 0 ? known.map((name) => `card-${name}`).join('+') : undefined;
		},
	},
};

/** A device's storage, as localStorage is, with what's kept in it. */
function deviceStore(items: Record<string, string> = {}) {
	const kept = new Map(Object.entries(items));
	const store: ErasableStore = {
		getItem: (key) => kept.get(key) ?? null,
		setItem: (key, value) => void kept.set(key, value),
		removeItem: (key) => void kept.delete(key),
	};
	return { kept, store, items: () => Object.fromEntries(kept) };
}

/** What carrying `items` over leaves in the device's storage. */
function carried(items: Record<string, string>): Record<string, string> {
	const device = deviceStore(items);
	carryOver(() => device.store, TARGETS);
	return device.items();
}

/** The value carrying `items` over keeps under this client's `key`. */
const carriedValue = (items: Record<string, string>, key: string): string | undefined =>
	carried(items)[key];

const SESSION = 'partydita:session';
const LOCALE = 'partydita.locale';
const VOLUME = 'partydita.sound';
const STREAMER = 'partydita.streaming';
const CARDS = 'partydita.cards';
const MARKER = 'partydita.carriedOver';

// Every way the carry-over could say something, which no test expects it to use.
const CONSOLE = ['log', 'info', 'warn', 'error', 'debug', 'trace'] as const;

beforeEach(() => {
	for (const method of CONSOLE) vi.spyOn(console, method);
});

afterEach(() => {
	for (const method of CONSOLE) expect(console[method]).not.toHaveBeenCalled();
	vi.restoreAllMocks();
});

describe('carryOver', () => {
	it('copies the previous client’s session token, and leaves its data where it was', () => {
		const previous = {
			'flutter.party.session': previousSession({ token: TOKEN, user: { id: 'p-1' } }),
			'flutter.party.locale': '"es"',
			'flutter.party.sound.volume': '0.6',
			'flutter.party.streamer': '"on"',
			'flutter.party.community.closed': '["lfg","night"]',
		};
		expect(carried(previous)).toEqual({
			...previous,
			[SESSION]: TOKEN,
			[LOCALE]: 'es',
			[VOLUME]: 'mid',
			[STREAMER]: 'yes',
			[CARDS]: 'card-lfg+card-night',
			[MARKER]: '1',
		});
	});

	it('skips a session that isn’t one', () => {
		for (const value of [
			'not json',
			'"not json either"',
			JSON.stringify({ token: TOKEN }),
			previousSession(null),
			previousSession([TOKEN]),
			previousSession({}),
			previousSession({ token: 42 }),
			previousSession({ token: '' }),
			previousSession({ token: 'a.b.c' }),
		]) {
			expect(carriedValue({ 'flutter.party.session': value }, SESSION)).toBeUndefined();
		}
	});

	it('copies the language the app has, by its language alone', () => {
		expect(carriedValue({ 'flutter.party.locale': '"es"' }, LOCALE)).toBe('es');
		expect(carriedValue({ 'flutter.party.locale': '"en"' }, LOCALE)).toBe('en');
		expect(carriedValue({ 'flutter.party.locale': '"es-CL"' }, LOCALE)).toBe('es');
		for (const value of ['"fr"', 'es', '42', 'null', '["es"]']) {
			expect(carriedValue({ 'flutter.party.locale': value }, LOCALE)).toBeUndefined();
		}
	});

	it('makes the volume the nearest level, the quieter of two as near', () => {
		const levelOf = (volume: string) =>
			carriedValue({ 'flutter.party.sound.volume': volume }, VOLUME);
		expect(levelOf('0')).toBe('mute');
		expect(levelOf('0.15')).toBe('whisper');
		expect(levelOf('0.35')).toBe('soft');
		expect(levelOf('1')).toBe('full');
		expect(levelOf('0.5')).toBe('mid');
		// Halfway between two levels, each of which the binary decimals make a hair nearer.
		expect(levelOf('0.25')).toBe('whisper');
		expect(levelOf('0.475')).toBe('soft');
		expect(levelOf('0.8')).toBe('mid');
		// Out of range, as the previous client played it.
		expect(levelOf('1.5')).toBe('full');
		expect(levelOf('-0.2')).toBe('mute');
	});

	it('keeps any sound that played audible, however quiet', () => {
		expect(carriedValue({ 'flutter.party.sound.volume': '0.01' }, VOLUME)).toBe('whisper');
	});

	it('finds the nearest level whatever order the levels come in', () => {
		const device = deviceStore({ 'flutter.party.sound.volume': '0.25' });
		carryOver(() => device.store, {
			...TARGETS,
			volume: { key: 'sound', levels: { full: 1, soft: 0.35, mute: 0, whisper: 0.15 } },
		});
		expect(device.items()[VOLUME]).toBe('whisper');
	});

	it('silences a volume the old mute silenced, whatever the volume said', () => {
		const muted = { 'flutter.party.sound.muted': 'true' };
		expect(carriedValue(muted, VOLUME)).toBe('mute');
		expect(carriedValue({ ...muted, 'flutter.party.sound.volume': '0.6' }, VOLUME)).toBe('mute');
		const unmuted = { 'flutter.party.sound.muted': 'false' };
		expect(carriedValue(unmuted, VOLUME)).toBeUndefined();
		expect(carriedValue({ ...unmuted, 'flutter.party.sound.volume': '1' }, VOLUME)).toBe('full');
	});

	it('copies no volume where none was kept, or none it can read', () => {
		expect(carriedValue({}, VOLUME)).toBeUndefined();
		for (const value of ['loud', '"0.5"', 'null', '[0.5]', '{}']) {
			expect(carriedValue({ 'flutter.party.sound.volume': value }, VOLUME)).toBeUndefined();
		}
		expect(carriedValue({ 'flutter.party.sound.muted': '"yes"' }, VOLUME)).toBeUndefined();
	});

	it('turns streamer mode on for any value the previous client kept, and only then', () => {
		for (const value of ['"on"', '"left"', '"right"', '', 'not json', 'null']) {
			expect(carriedValue({ 'flutter.party.streamer': value }, STREAMER)).toBe('yes');
		}
		expect(carriedValue({}, STREAMER)).toBeUndefined();
	});

	it('copies the community cards it closed, as this client keeps those it knows', () => {
		const cardsOf = (value: string) =>
			carriedValue({ 'flutter.party.community.closed': value }, CARDS);
		expect(cardsOf('["night"]')).toBe('card-night');
		expect(cardsOf('["lfg",42,null,"night"]')).toBe('card-lfg+card-night');
		for (const value of ['[]', '["daily"]', '"lfg"', 'lfg', 'null', '{"lfg":true}']) {
			expect(cardsOf(value)).toBeUndefined();
		}
		expect(carriedValue({}, CARDS)).toBeUndefined();
	});

	it('overwrites nothing this client already kept', () => {
		const mine = {
			[SESSION]: 'mine',
			[LOCALE]: 'en',
			[VOLUME]: 'full',
			[STREAMER]: 'no',
			[CARDS]: '',
		};
		const items = carried({
			...mine,
			'flutter.party.session': previousSession({ token: TOKEN }),
			'flutter.party.locale': '"es"',
			'flutter.party.sound.volume': '0',
			'flutter.party.streamer': '"on"',
			'flutter.party.community.closed': '["lfg"]',
		});
		expect(items).toMatchObject(mine);
	});

	it('runs once per device: what this client forgets afterwards stays forgotten', () => {
		const device = deviceStore({
			'flutter.party.session': previousSession({ token: TOKEN }),
			'flutter.party.streamer': '"on"',
		});
		carryOver(() => device.store, TARGETS);
		expect(device.kept.get(SESSION)).toBe(TOKEN);
		device.kept.delete(SESSION);
		device.kept.set(STREAMER, 'no');
		// The next start.
		carryOver(() => device.store, TARGETS);
		expect(device.kept.get(SESSION)).toBeUndefined();
		expect(device.kept.get(STREAMER)).toBe('no');
	});

	it('marks a device with nothing to carry as done too', () => {
		expect(carried({})).toEqual({ [MARKER]: '1' });
	});

	it('does nothing, and never throws, where the storage can’t be reached', () => {
		const blocked = (): ErasableStore => {
			throw new Error('SecurityError');
		};
		expect(() => carryOver(blocked, TARGETS)).not.toThrow();
		expect(() => carryOver(() => null, TARGETS)).not.toThrow();
		expect(() => carryOver(() => undefined, TARGETS)).not.toThrow();
	});

	it('never throws on a storage whose reads or writes fail, and tries again on the next start', () => {
		const previous = {
			'flutter.party.session': previousSession({ token: TOKEN }),
			'flutter.party.locale': '"es"',
		};
		const device = deviceStore(previous);
		const reads = { ...device.store, getItem: () => failure('SecurityError') };
		expect(() => carryOver(() => reads, TARGETS)).not.toThrow();
		const full = { ...device.store, setItem: () => failure('QuotaExceededError') };
		expect(() => carryOver(() => full, TARGETS)).not.toThrow();
		expect(device.items()).toEqual(previous);
		// Room for one value only: the next start carries the rest, with nothing kept overwritten.
		let room = 1;
		const tight = {
			...device.store,
			setItem: (key: string, value: string) => {
				if (room-- <= 0) failure('QuotaExceededError');
				device.store.setItem(key, value);
			},
		};
		carryOver(() => tight, TARGETS);
		expect(device.items()).toEqual({ ...previous, [SESSION]: TOKEN });
		carryOver(() => device.store, TARGETS);
		expect(device.items()).toEqual({
			...previous,
			[SESSION]: TOKEN,
			[LOCALE]: 'es',
			[MARKER]: '1',
		});
	});

	it('throws nothing that could carry what it read, a value it can’t parse included', () => {
		// A parse error's message quotes the text it failed on.
		const secret = 'made-up-secret';
		expect(() =>
			carried({
				'flutter.party.session': `{"token":"${secret}"`,
				'flutter.party.locale': secret,
				'flutter.party.sound.volume': secret,
				'flutter.party.sound.muted': secret,
				'flutter.party.streamer': secret,
			}),
		).not.toThrow();
	});
});

function failure(name: string): never {
	throw new Error(name);
}
