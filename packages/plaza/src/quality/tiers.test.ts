import { describe, expect, it } from 'vitest';
import { firstTier } from './tiers';

describe('firstTier', () => {
	it('starts phones and computers on the high tier', () => {
		expect(firstTier('mobile', false)).toBe('high');
		expect(firstTier('desktop', false)).toBe('high');
	});

	it('starts a device that draws on the CPU on the low tier, whatever its kind', () => {
		expect(firstTier('mobile', true)).toBe('low');
		expect(firstTier('desktop', true)).toBe('low');
	});
});
