import { describe, expect, it } from 'vitest';
import { BUILD_NUMBER_SETTING, buildNumberOf } from './buildNumber.ts';

const NOW = 1_765_600_000_000;
const now = () => NOW;

describe('buildNumberOf', () => {
	it('is the time the build is made, where nothing pins it', () => {
		expect(buildNumberOf({}, now)).toBe(NOW);
		expect(buildNumberOf({ VITE_EXTRA_LOCALES: 'pt' }, now)).toBe(NOW);
	});

	it('is the number the environment pins, whatever the time', () => {
		expect(buildNumberOf({ [BUILD_NUMBER_SETTING]: '1700000000000' }, now)).toBe(1_700_000_000_000);
		expect(buildNumberOf({ [BUILD_NUMBER_SETTING]: '1' }, now)).toBe(1);
	});

	it('throws on a pin that isn’t a whole number of milliseconds over zero', () => {
		for (const pinned of [
			'',
			'0',
			'-5',
			'12.5',
			'1e12',
			' 17',
			'now',
			'017',
			'99999999999999999',
		]) {
			expect(() => buildNumberOf({ [BUILD_NUMBER_SETTING]: pinned }, now), pinned).toThrow(
				BUILD_NUMBER_SETTING,
			);
		}
	});
});
