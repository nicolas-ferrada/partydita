import { UNAVAILABLE, type Platform } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { dismissNotice, noticeDismissed } from './softwareNotice';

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

describe('the software rendering notice’s dismissal', () => {
	it('is remembered once the player dismisses it', () => {
		const storage = memoryStorage();
		expect(noticeDismissed(storage)).toBe(false);
		dismissNotice(storage);
		expect(noticeDismissed(storage)).toBe(true);
	});

	it('ignores a value it didn’t save', () => {
		const storage = memoryStorage();
		if (storage.available) storage.set('softwareNotice', 'later');
		expect(noticeDismissed(storage)).toBe(false);
	});

	it('is never remembered, and dismissing does nothing, without storage', () => {
		expect(() => dismissNotice(UNAVAILABLE)).not.toThrow();
		expect(noticeDismissed(UNAVAILABLE)).toBe(false);
	});

	it('isn’t remembered where the device can’t save it', () => {
		const full: Platform['storage'] = { available: true, get: () => undefined, set: () => false };
		dismissNotice(full);
		expect(noticeDismissed(full)).toBe(false);
	});
});
