import { UNAVAILABLE, type Platform } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { GRAPHICS, qualityOf, saveGraphics, savedGraphics } from './graphics';

function memoryStorage(): Platform['storage'] & { available: true } {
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

describe('the graphics setting', () => {
	it('is automatic before the player picks', () => {
		expect(savedGraphics(memoryStorage())).toBe('auto');
	});

	it.each(GRAPHICS)('remembers %s', (graphics) => {
		const storage = memoryStorage();
		saveGraphics(storage, graphics);
		expect(savedGraphics(storage)).toBe(graphics);
	});

	it.each(['', 'ultra', 'HIGH', ' low', 'null', '{}'])(
		'is automatic when the saved value %j is no choice',
		(saved) => {
			const storage = memoryStorage();
			storage.set('graphics', saved);
			expect(savedGraphics(storage)).toBe('auto');
		},
	);

	it('is automatic, and saving it does nothing, without storage', () => {
		expect(() => saveGraphics(UNAVAILABLE, 'off')).not.toThrow();
		expect(savedGraphics(UNAVAILABLE)).toBe('auto');
	});

	it('draws the 3D plaza at each choice but off', () => {
		expect(GRAPHICS.map(qualityOf)).toEqual(['auto', 'high', 'medium', 'low', undefined]);
	});
});
