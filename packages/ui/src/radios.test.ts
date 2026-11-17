import { describe, expect, it } from 'vitest';
import { keepCurrent } from './radios';

describe('keepCurrent', () => {
	it('checks the one picked before again where a pick didn’t take at once', () => {
		// The browser checked Spanish as it was pressed; English is still the one picked.
		const radios = [{ checked: false }, { checked: true }];
		keepCurrent(radios, ['en', 'es'], 'en');
		expect(radios.map(({ checked }) => checked)).toEqual([true, false]);
	});

	it('leaves the one pressed checked where the pick took', () => {
		const radios = [{ checked: false }, { checked: true }];
		keepCurrent(radios, ['en', 'es'], 'es');
		expect(radios.map(({ checked }) => checked)).toEqual([false, true]);
	});

	it('checks none where none is picked', () => {
		const radios = [{ checked: true }, { checked: false }];
		keepCurrent(radios, ['en', 'es'], undefined);
		expect(radios.map(({ checked }) => checked)).toEqual([false, false]);
	});
});
