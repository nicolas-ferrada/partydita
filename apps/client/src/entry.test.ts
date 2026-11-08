import { UNAVAILABLE, type Platform, type SessionState } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { showsEntry } from './entry';

const DEVICE = {
	savedSession: () => undefined,
	saveSession: () => false,
	forgetSession: () => {},
};

const WITH_ENTRY: Platform['identity'] = {
	available: true,
	...DEVICE,
	entry: { available: true },
	signIn: UNAVAILABLE,
	redirect: UNAVAILABLE,
};

const WITHOUT_ENTRY: Platform['identity'] = {
	available: true,
	...DEVICE,
	entry: UNAVAILABLE,
	signIn: { available: true, authorize: async () => ({ kind: 'declined' }) },
	redirect: UNAVAILABLE,
};

const SIGNED_IN: SessionState = {
	user: { id: 'id', name: 'Luna', kind: 'guest', avatar: null, level: 1 },
	claims: { aud: 'session', sub: 'id', name: 'Luna', kind: 'guest', exp: 1_784_000_000 },
	consent: true,
};

describe('showsEntry', () => {
	it('shows where the platform signs in on an entry and there’s no session', () => {
		expect(showsEntry(WITH_ENTRY, null)).toBe(true);
	});

	it('doesn’t show while there’s a session', () => {
		expect(showsEntry(WITH_ENTRY, SIGNED_IN)).toBe(false);
	});

	it('doesn’t show where the platform signs the player in by itself, or has no identity', () => {
		expect(showsEntry(WITHOUT_ENTRY, null)).toBe(false);
		expect(showsEntry(UNAVAILABLE, null)).toBe(false);
	});
});
