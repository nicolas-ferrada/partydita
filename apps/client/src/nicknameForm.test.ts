import { describe, expect, it } from 'vitest';
import { draftAfterSave } from './nicknameForm';

describe('draftAfterSave', () => {
	it('lets the field show the saved nickname when the draft is still what was sent', () => {
		expect(draftAfterSave('Lunita', 'Lunita')).toBeUndefined();
	});

	it('keeps what the player typed while the save was on its way', () => {
		expect(draftAfterSave('Lunita!', 'Lunita')).toBe('Lunita!');
		expect(draftAfterSave('', 'Lunita')).toBe('');
	});
});
