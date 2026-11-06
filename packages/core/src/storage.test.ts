import { describe, expect, it } from 'vitest';
import { preferenceStorage, type KeyValueStore } from './storage';

function memoryStore(): KeyValueStore & { readonly items: Map<string, string> } {
	const items = new Map<string, string>();
	return {
		items,
		getItem: (key) => items.get(key) ?? null,
		setItem: (key, value) => void items.set(key, value),
	};
}

const failing: KeyValueStore = {
	getItem: () => {
		throw new Error('SecurityError');
	},
	setItem: () => {
		throw new Error('QuotaExceededError');
	},
};

describe('preferenceStorage', () => {
	it('saves and reads values, under the app’s own prefix', () => {
		const store = memoryStore();
		const storage = preferenceStorage(() => store);
		if (!storage.available) throw new Error('storage should be available');
		expect(storage.set('locale', 'es')).toBe(true);
		expect(storage.get('locale')).toBe('es');
		expect([...store.items.keys()]).toEqual(['partydita.locale']);
	});

	it('reads nothing for a key never saved', () => {
		const storage = preferenceStorage(memoryStore);
		expect(storage.available && storage.get('locale')).toBeUndefined();
	});

	it('is unavailable when the store can’t be reached', () => {
		const blocked = (): KeyValueStore => {
			throw new Error('SecurityError');
		};
		expect(preferenceStorage(blocked).available).toBe(false);
		expect(preferenceStorage(() => null).available).toBe(false);
	});

	it('never throws when a read or a write fails', () => {
		const storage = preferenceStorage(() => failing);
		if (!storage.available) throw new Error('storage should be available');
		expect(storage.get('locale')).toBeUndefined();
		expect(storage.set('locale', 'es')).toBe(false);
	});
});
