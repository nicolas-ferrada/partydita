import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebPlatform } from './platform';

describe('the web platform', () => {
	it('signs a player with no session in on the entry, and with a provider by redirect', () => {
		expect(createWebPlatform().identity).toMatchObject({
			available: true,
			entry: { available: true },
			signIn: { available: false },
			redirect: { available: true },
		});
	});

	it('leaves links to open in a new tab by themselves', () => {
		expect(createWebPlatform().externalLinks).toEqual({ available: false });
	});

	it('tells a room the player plays in a browser', () => {
		expect(createWebPlatform().roomPlatform).toBe('web');
	});

	it('runs in no Activity, so it has no Activity’s room', () => {
		expect(createWebPlatform().activityRoom).toEqual({ available: false });
	});

	// Tests run without a window: it's read only once an invite is asked for.
	it('invites through the browser', () => {
		expect(createWebPlatform().invite).toMatchObject({ available: true });
	});
});
