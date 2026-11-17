// "Your profile"'s one wait, from the press to what it shows: its code, then the profile, under one
// shape; once the profile showed, nothing of the frame's; and the shape laid out as the session
// says the profile will be, a guest's or an account's, its community's row with a line or none.
import { RANKS, WEB_SIGN_IN_PROVIDERS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { profileShape, profileWaits } from './profileWait';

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

describe('profileShape', () => {
	const SILVER = RANKS[1].from;

	it('lays out an account’s profile, its community’s row first', () => {
		expect(profileShape({ kind: 'user', level: 1 }, true)).toEqual({
			guest: false,
			signIns: 0,
			communityHint: false,
		});
	});

	it('lays out a guest’s, with the ways to sign in where the platform has them', () => {
		expect(profileShape({ kind: 'guest', level: 1 }, true)).toEqual({
			guest: true,
			signIns: WEB_SIGN_IN_PROVIDERS.length,
			communityHint: false,
		});
		expect(profileShape({ kind: 'guest', level: 1 }, false).signIns).toBe(0);
	});

	it('holds the community’s line where the session’s level shows off a rank', () => {
		expect(profileShape({ kind: 'user', level: SILVER - 1 }, true).communityHint).toBe(false);
		expect(profileShape({ kind: 'user', level: SILVER }, true).communityHint).toBe(true);
		expect(profileShape({ kind: 'guest', level: SILVER }, false).communityHint).toBe(true);
	});
});
