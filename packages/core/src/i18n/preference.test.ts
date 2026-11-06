import { describe, expect, it } from 'vitest';
import { UNAVAILABLE } from '../capability';
import type { Platform } from '../platform';
import { saveLocale, savedLocale } from './preference';

function memoryStorage(): Platform['storage'] {
	const values = new Map<string, string>();
	return {
		available: true,
		get: (key) => values.get(key),
		set: (key, value) => {
			values.set(key, value);
			return true;
		},
	};
}

describe('the saved locale', () => {
	it('is what the player picked last', () => {
		const storage = memoryStorage();
		saveLocale(storage, 'es');
		saveLocale(storage, 'en');
		expect(savedLocale(storage)).toBe('en');
	});

	it('is nothing before the player picks', () => {
		expect(savedLocale(memoryStorage())).toBeUndefined();
	});

	it('is ignored when the app no longer has it', () => {
		const storage = memoryStorage();
		if (storage.available) storage.set('locale', 'pt');
		expect(savedLocale(storage)).toBeUndefined();
	});

	it('is nothing, and saving it does nothing, without storage', () => {
		expect(() => saveLocale(UNAVAILABLE, 'es')).not.toThrow();
		expect(savedLocale(UNAVAILABLE)).toBeUndefined();
	});
});
