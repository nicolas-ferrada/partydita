import { UNAVAILABLE, type Platform } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SIZE, saveSize, savedSize, SIZES } from './interfaceSize';
import { createInterfaceSizeSetting } from './interfaceSizeSetting.svelte';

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

describe('the interface’s size', () => {
	it('offers its own size up to twice it, in steps of a quarter', () => {
		expect(SIZES).toEqual([1, 1.25, 1.5, 1.75, 2]);
		expect(DEFAULT_SIZE).toBe(1);
	});

	it('is its own size before the player picks', () => {
		expect(savedSize(memoryStorage())).toBe(1);
	});

	it.each(SIZES)('remembers %s', (size) => {
		const storage = memoryStorage();
		saveSize(storage, size);
		expect(savedSize(storage)).toBe(size);
	});

	it.each(['', '0', '3', '1.3', 'big', '-1', 'NaN', 'null'])(
		'is its own size when the saved value %j is no choice',
		(saved) => {
			const storage = memoryStorage();
			storage.set('interfaceSize', saved);
			expect(savedSize(storage)).toBe(1);
		},
	);

	it('is its own size on a device that keeps nothing, and picking breaks nothing', () => {
		expect(() => saveSize(UNAVAILABLE, 2)).not.toThrow();
		expect(savedSize(UNAVAILABLE)).toBe(1);
	});
});

describe('the interface’s size as a setting', () => {
	it('starts at the device’s pick, and grows the page to a new one at once and keeps it', () => {
		const storage = memoryStorage();
		saveSize(storage, 1.25);
		const applied: number[] = [];
		const setting = createInterfaceSizeSetting(
			storage,
			() => true,
			(size) => applied.push(size),
		);
		expect(setting.current).toBe(1.25);
		setting.set(2);
		expect(setting.current).toBe(2);
		expect(applied).toEqual([2]);
		expect(savedSize(storage)).toBe(2);
	});

	it('is there only where the browser draws the page’s zoom as the standard says', () => {
		const storage = memoryStorage();
		const nowhere = createInterfaceSizeSetting(
			storage,
			() => false,
			() => {},
		);
		const here = createInterfaceSizeSetting(
			storage,
			() => true,
			() => {},
		);
		expect(nowhere.available).toBe(false);
		expect(here.available).toBe(true);
	});
});
