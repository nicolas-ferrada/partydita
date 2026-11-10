import { preferenceStorage, UNAVAILABLE, type KeyValueStore } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { createStreamerMode } from './streamerMode';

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

describe('createStreamerMode', () => {
	it('starts off on a device that never had it', () => {
		const { storage } = deviceStore();
		expect(createStreamerMode(storage).on).toBe(false);
	});

	it('is remembered on the device, for the next page', () => {
		const { storage } = deviceStore();
		createStreamerMode(storage).set(true);
		// A reload: a new page, on the same device.
		const reloaded = createStreamerMode(storage);
		expect(reloaded.on).toBe(true);
		reloaded.set(false);
		expect(createStreamerMode(storage).on).toBe(false);
	});

	it('keeps only whether it’s on, under the app’s own prefix', () => {
		const { items, storage } = deviceStore();
		createStreamerMode(storage).set(true);
		expect([...items]).toEqual([['partydita.streamerMode', 'on']]);
	});

	it('reads anything it didn’t write as off', () => {
		const { items, storage } = deviceStore();
		items.set('partydita.streamerMode', 'true');
		expect(createStreamerMode(storage).on).toBe(false);
	});

	it('tells its subscribers now and on each change, and nothing for the same again', () => {
		const { storage } = deviceStore();
		const mode = createStreamerMode(storage);
		const told: boolean[] = [];
		const stop = mode.subscribe((on) => told.push(on));
		mode.set(true);
		mode.set(true);
		mode.set(false);
		stop();
		mode.set(true);
		expect(told).toEqual([false, true, false]);
	});

	it('lasts as long as the page where the device can’t keep it', () => {
		const mode = createStreamerMode(UNAVAILABLE);
		mode.set(true);
		expect(mode.on).toBe(true);
		expect(createStreamerMode(UNAVAILABLE).on).toBe(false);
	});
});
