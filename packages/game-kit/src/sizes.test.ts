import { describe, expect, it, vi } from 'vitest';
import { SIZES } from './sizes';

// The theme with a row of another height, as a change to it would leave it.
vi.mock('@partydita/ui/theme', async (original) => {
	const theme = await original<typeof import('@partydita/ui/theme')>();
	return { ...theme, SIZE: { ...theme.SIZE, row: 61 } };
});

describe('the sizes a game computes with', () => {
	it('reads a row’s height from the theme, so that a change there reaches every game', () => {
		expect(SIZES.row).toBe(61);
	});
});
