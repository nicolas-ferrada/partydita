import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebPlatform } from './platform';

afterEach(() => {
	vi.unstubAllGlobals();
});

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

	it('can’t tell whether it’s on air without a window', () => {
		expect(createWebPlatform().onAir).toEqual({ available: false });
	});

	it('can’t tell whether it’s on air in a browser that OBS doesn’t show', () => {
		vi.stubGlobal('window', new EventTarget());
		expect(createWebPlatform().onAir).toEqual({ available: false });
	});

	it('tells whether it’s on air where OBS shows the page', () => {
		vi.stubGlobal('window', Object.assign(new EventTarget(), { obsstudio: { getStatus() {} } }));
		expect(createWebPlatform().onAir).toMatchObject({ available: true });
	});
});
