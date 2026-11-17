// "Your profile"'s one wait, from the press to what it shows: its code, then the profile, under one
// shape; once the profile showed, nothing of the frame's.
import { describe, expect, it } from 'vitest';
import { profileWaits } from './profileWait';

describe('profileWaits', () => {
	it('waits while the profile’s code comes, whatever else', () => {
		for (const coming of [undefined, true, false]) {
			expect(profileWaits(false, true, coming)).toBe(true);
		}
	});

	it('goes on waiting, the code there, until the profile says what it shows is there', () => {
		// The profile just mounted, under the shape, and hasn't said yet.
		expect(profileWaits(true, true, undefined)).toBe(true);
		// The profile is on its way.
		expect(profileWaits(true, true, true)).toBe(true);
		// It's there, or why it didn't come.
		expect(profileWaits(true, true, false)).toBe(false);
	});

	it('leaves a wait after the profile showed to the profile, with shapes of its own', () => {
		expect(profileWaits(true, false, true)).toBe(false);
		expect(profileWaits(true, false, undefined)).toBe(false);
	});
});
