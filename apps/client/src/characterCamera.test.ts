import { SIZE } from '@partydita/ui/theme';
import { describe, expect, it } from 'vitest';
import { characterCover } from './characterCamera';

describe('characterCover', () => {
	it('keeps the player clear of the panel at the right, and its gap, on a computer', () => {
		expect(characterCover('computer', true)).toBe(SIZE.sheetWidth + SIZE.inset.computer);
		expect(characterCover('computer', true)).toBe(464);
	});

	it('leaves the camera as it is on a phone, where the plaza’s box frames the table', () => {
		expect(characterCover('phone', true)).toBeNull();
	});

	it('leaves the camera as it is once the step is gone', () => {
		expect(characterCover('computer', false)).toBeNull();
		expect(characterCover('phone', false)).toBeNull();
	});
});
