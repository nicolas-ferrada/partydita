import { preferenceStorage, UNAVAILABLE, type KeyValueStore } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { createSecretGames, EVERY_SECRET_HIDDEN } from './secretGames';

/** The device's storage, as a page's localStorage that outlives the page. */
function deviceStore() {
	const items = new Map<string, string>();
	const store: KeyValueStore = {
		getItem: (key) => items.get(key) ?? null,
		setItem: (key, value) => {
			items.set(key, value);
		},
	};
	return { items, storage: preferenceStorage(() => store) };
}

describe('createSecretGames', () => {
	it('hides every game’s secrets on a device that never chose, any game’s', () => {
		const { storage } = deviceStore();
		const secrets = createSecretGames(storage);
		expect(secrets.hides('twenty_one')).toBe(true);
		expect(secrets.hides('a_game_from_later')).toBe(true);
	});

	it('shows a game’s secrets once the player chooses it, and hides them again', () => {
		const { storage } = deviceStore();
		const secrets = createSecretGames(storage);
		secrets.set('twenty_one', false);
		expect(secrets.hides('twenty_one')).toBe(false);
		expect(secrets.hides('rate')).toBe(true);
		secrets.set('twenty_one', true);
		expect(secrets.hides('twenty_one')).toBe(true);
	});

	it('is remembered on the device, for the next page', () => {
		const { storage } = deviceStore();
		const first = createSecretGames(storage);
		first.set('twenty_one', false);
		first.set('rate', false);
		// A reload: a new page, on the same device.
		const reloaded = createSecretGames(storage);
		expect(reloaded.hides('twenty_one')).toBe(false);
		expect(reloaded.hides('rate')).toBe(false);
		expect(reloaded.hides('impostor')).toBe(true);
		reloaded.set('rate', true);
		expect(createSecretGames(storage).hides('rate')).toBe(true);
		expect(createSecretGames(storage).hides('twenty_one')).toBe(false);
	});

	it('keeps only the games that show their secrets, under the app’s own prefix', () => {
		const { items, storage } = deviceStore();
		const secrets = createSecretGames(storage);
		secrets.set('twenty_one', false);
		secrets.set('rate', false);
		expect([...items]).toEqual([['partydita.streamerMode.shown', 'twenty_one,rate']]);
		secrets.set('twenty_one', true);
		secrets.set('rate', true);
		expect([...items]).toEqual([['partydita.streamerMode.shown', '']]);
		expect(createSecretGames(storage).hides('rate')).toBe(true);
	});

	it('tells its subscribers now and on each change, a new set each time, and nothing for the same again', () => {
		const { storage } = deviceStore();
		const secrets = createSecretGames(storage);
		const told: ReadonlySet<string>[] = [];
		const stop = secrets.subscribe((shown) => told.push(shown));
		secrets.set('twenty_one', false);
		secrets.set('twenty_one', false);
		secrets.set('impostor', true);
		secrets.set('twenty_one', true);
		stop();
		secrets.set('rate', false);
		expect(told.map((shown) => [...shown])).toEqual([[], ['twenty_one'], []]);
		expect(new Set(told).size).toBe(3);
	});

	it('lasts as long as the page where the device can’t keep it', () => {
		const secrets = createSecretGames(UNAVAILABLE);
		secrets.set('twenty_one', false);
		expect(secrets.hides('twenty_one')).toBe(false);
		expect(createSecretGames(UNAVAILABLE).hides('twenty_one')).toBe(true);
	});
});

describe('EVERY_SECRET_HIDDEN', () => {
	it('hides every game’s secrets, and never changes', () => {
		const told: ReadonlySet<string>[] = [];
		EVERY_SECRET_HIDDEN.subscribe((shown) => told.push(shown))();
		expect(told.map((shown) => [...shown])).toEqual([[]]);
		expect(EVERY_SECRET_HIDDEN.hides('impostor')).toBe(true);
	});
});
