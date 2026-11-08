import { UNAVAILABLE, type Platform } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { saveVolume, savedVolume, VOLUME_GAINS, VOLUMES } from './volume';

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

describe('the volume', () => {
	it('is low before the player picks, as quiet as in the production client', () => {
		const volume = savedVolume(memoryStorage());
		expect(volume).toBe('low');
		expect(VOLUME_GAINS[volume]).toBe(0.35);
	});

	it.each(VOLUMES)('remembers %s', (volume) => {
		const storage = memoryStorage();
		saveVolume(storage, volume);
		expect(savedVolume(storage)).toBe(volume);
	});

	it('is silence when off, and each level louder than the one before', () => {
		const gains = VOLUMES.map((volume) => VOLUME_GAINS[volume]);
		expect(gains[0]).toBe(0);
		expect(gains.at(-1)).toBe(1);
		for (let i = 1; i < gains.length; i += 1) expect(gains[i]).toBeGreaterThan(gains[i - 1] ?? 1);
	});

	it.each(['', 'loud', 'OFF', '0.5', 'null'])(
		'is low when the saved value %j is no level',
		(saved) => {
			const storage = memoryStorage();
			storage.set('volume', saved);
			expect(savedVolume(storage)).toBe('low');
		},
	);

	it('is low, and saving it does nothing, without storage', () => {
		expect(() => saveVolume(UNAVAILABLE, 'off')).not.toThrow();
		expect(savedVolume(UNAVAILABLE)).toBe('low');
	});
});
