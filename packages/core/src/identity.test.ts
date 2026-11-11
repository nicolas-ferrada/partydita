import { describe, expect, it } from 'vitest';
import { identityStorage, type ErasableStore } from './identity';
import { preferenceStorage } from './storage';

function memoryStore(): ErasableStore & { readonly items: Map<string, string> } {
	const items = new Map<string, string>();
	return {
		items,
		getItem: (key) => items.get(key) ?? null,
		setItem: (key, value) => void items.set(key, value),
		removeItem: (key) => void items.delete(key),
	};
}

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

describe('identityStorage', () => {
	it('keeps a session token, replaces it and forgets it', () => {
		const identity = identityStorage(memoryStore);
		expect(identity.savedSession()).toBeUndefined();
		expect(identity.saveSession('a.b.c')).toBe(true);
		expect(identity.saveSession('d.e.f')).toBe(true);
		expect(identity.savedSession()).toBe('d.e.f');
		identity.forgetSession();
		expect(identity.savedSession()).toBeUndefined();
	});

	it('keeps it where no preference can read or overwrite it', () => {
		const store = memoryStore();
		identityStorage(() => store).saveSession('a.b.c');
		const preferences = preferenceStorage(() => store);
		if (!preferences.available) throw new Error('the preferences should be available');
		for (const key of ['session', 'partydita.session', ':session', '']) {
			expect(preferences.get(key)).toBeUndefined();
			preferences.set(key, 'x');
		}
		expect(identityStorage(() => store).savedSession()).toBe('a.b.c');
	});

	it('forgets the previous client’s session too, and leaves the rest of its data', () => {
		const store = memoryStore();
		const previous = { 'flutter.party.locale': '"es"', 'flutter.party.streamer': '"on"' };
		for (const [key, value] of Object.entries(previous)) store.items.set(key, value);
		store.items.set('flutter.party.session', '"{\\"token\\":\\"a.b.c\\"}"');
		const identity = identityStorage(() => store);
		identity.saveSession('a.b.c');
		identity.forgetSession();
		expect(Object.fromEntries(store.items)).toEqual(previous);
	});

	it('keeps nothing, and never throws, where the store can’t be reached', () => {
		const blocked = (): ErasableStore => {
			throw new Error('SecurityError');
		};
		for (const identity of [identityStorage(blocked), identityStorage(() => null)]) {
			expect(identity.saveSession('a.b.c')).toBe(false);
			expect(identity.savedSession()).toBeUndefined();
			identity.forgetSession();
		}
	});

	it('never throws when a read, a write or a removal fails', () => {
		const identity = identityStorage(() => failing);
		expect(identity.saveSession('a.b.c')).toBe(false);
		expect(identity.savedSession()).toBeUndefined();
		identity.forgetSession();
	});
});
