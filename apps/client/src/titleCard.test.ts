import { SIZE } from '@partydita/ui/theme';
import { describe, expect, it } from 'vitest';
import { titleCardCover } from './titleCard';

describe('titleCardCover', () => {
	it('covers the plaza from the screen’s left to the card’s right edge on a computer', () => {
		expect(titleCardCover('computer', true)).toBe(SIZE.titleCardSide + SIZE.titleCard);
		expect(titleCardCover('computer', true)).toBe(472);
	});

	it('covers nothing of its left on a phone, where the card is a sheet at the foot', () => {
		expect(titleCardCover('phone', true)).toBe(0);
	});

	it('covers nothing once the card is gone', () => {
		expect(titleCardCover('computer', false)).toBe(0);
		expect(titleCardCover('phone', false)).toBe(0);
	});
});
