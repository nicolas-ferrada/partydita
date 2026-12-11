import { SIZE } from '@partydita/ui/theme';
import { describe, expect, it } from 'vitest';
import { characterCover } from './characterCamera';

describe('characterCover', () => {
	it('keeps the player clear of the panel at the right, and its gap, on a computer', () => {
		expect(characterCover('computer', true, false)).toBe(SIZE.sheetWidth + SIZE.inset.computer);
		expect(characterCover('computer', true, false)).toBe(464);
	});

	it('frames the player in the whole box over a phone’s sheet, where nothing covers its right', () => {
		expect(characterCover('phone', true, true)).toBe(0);
	});

	it('leaves the camera as it is on a phone with no box, as one turned sideways', () => {
		expect(characterCover('phone', true, false)).toBeNull();
	});

	it('leaves the camera as it is once the sheet is gone', () => {
		expect(characterCover('computer', false, false)).toBeNull();
		expect(characterCover('phone', false, true)).toBeNull();
		expect(characterCover('phone', false, false)).toBeNull();
	});
});
