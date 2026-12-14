import { describe, expect, it } from 'vitest';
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

	it('runs in no Activity, so nobody else has it open', () => {
		expect(createWebPlatform().activityPeople).toEqual({ available: false });
	});

	it('runs in no Activity, so in no server’s channel', () => {
		expect(createWebPlatform().activityChannel).toBeUndefined();
	});

	// Tests run without a window: it's read only once an invite is asked for.
	it('invites through the browser, by the room’s link, which it copies alone too', () => {
		expect(createWebPlatform().invite).toMatchObject({
			available: true,
			linkCopy: { available: true },
		});
	});

	it('copies through the browser', () => {
		expect(createWebPlatform().clipboard).toMatchObject({ available: true });
	});

	// Tests run without a window, as a browser with no share sheet.
	it('shares no text where the browser has no share sheet', () => {
		expect(createWebPlatform().textShare).toEqual({ available: false });
	});

	it('downloads an image where the browser has no share sheet', () => {
		expect(createWebPlatform().imageShare).toMatchObject({
			available: true,
			label: 'share.downloadImage',
		});
	});

	it('leaves this version with a reload, which a game this version lacks says how', () => {
		expect(createWebPlatform().relaunch).toMatchObject({
			available: true,
			label: 'newVersion.reload',
			missingGame: 'newVersion.missingGame',
		});
	});

	// A page has nothing to wait for, so it never fails to get ready.
	it('has no lifecycle to wait for', () => {
		expect(createWebPlatform().lifecycle).toEqual({ available: false });
	});

	it('can’t close the tab the player opened', () => {
		expect(createWebPlatform().close).toEqual({ available: false });
	});
});
