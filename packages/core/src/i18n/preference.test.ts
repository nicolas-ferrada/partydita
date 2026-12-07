import { describe, expect, it } from 'vitest';
import { UNAVAILABLE } from '../capability';
import type { Platform } from '../platform';
import type { Locale } from './locale';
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

const OFFERED: readonly Locale[] = ['es', 'en', 'pt'];

describe('the saved locale', () => {
	it('is what the player picked last', () => {
		const storage = memoryStorage();
		saveLocale(storage, 'es');
		saveLocale(storage, 'pt');
		expect(savedLocale(storage, OFFERED)).toBe('pt');
	});

	it('is nothing before the player picks', () => {
		expect(savedLocale(memoryStorage(), OFFERED)).toBeUndefined();
	});

	it('is ignored when the app no longer has it', () => {
		const storage = memoryStorage();
		if (storage.available) storage.set('locale', 'fr');
		expect(savedLocale(storage, OFFERED)).toBeUndefined();
	});

	it('is ignored when the build doesn’t offer it', () => {
		const storage = memoryStorage();
		saveLocale(storage, 'pt');
		expect(savedLocale(storage, ['es', 'en'])).toBeUndefined();
	});

	it('is nothing, and saving it does nothing, without storage', () => {
		expect(() => saveLocale(UNAVAILABLE, 'es')).not.toThrow();
		expect(savedLocale(UNAVAILABLE, OFFERED)).toBeUndefined();
	});
});
