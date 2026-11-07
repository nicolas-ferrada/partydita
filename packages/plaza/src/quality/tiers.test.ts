import { describe, expect, it } from 'vitest';
import { firstTier, warmsOtherTiers } from './tiers';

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

describe('warmsOtherTiers', () => {
	it('compiles the other tiers ahead with a graphics card', () => {
		expect(warmsOtherTiers(false)).toBe(true);
	});

	it("doesn't where the plaza draws on the CPU, whose compiling would stall the page", () => {
		expect(warmsOtherTiers(true)).toBe(false);
	});
});
