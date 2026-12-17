import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebPlatform } from './platform';

/** A page's storage that keeps what it's given, and records every key written to it. */
function recordingStorage() {
	const kept = new Map<string, string>();
	const written: string[] = [];
	return {
		written,
		values: () => [...kept.values()],
		store: {
			getItem: (key: string) => kept.get(key) ?? null,
			setItem: (key: string, value: string) => {
				written.push(key);
				kept.set(key, value);
			},
			removeItem: (key: string) => void kept.delete(key),
		},
	};
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('the web platform', () => {
	it('reads the source of the link that opened the page from its address, cleaned', () => {
		const at = (search: string) => createWebPlatform(new URLSearchParams(search)).linkSource;
		expect(at('?from=ad-tiktok')).toBe('ad-tiktok');
		expect(at('?room=ABCD&lang=es&from=invite')).toBe('invite');
		expect(at('?from=Bio%20Link!')).toBe('biolink');
		expect(at('?room=ABCD')).toBeUndefined();
		expect(at('?from=')).toBeUndefined();
		expect(createWebPlatform().linkSource).toBeUndefined();
	});

	it('reads it once, as it’s created: a later change to the address changes nothing', () => {
		const query = new URLSearchParams('?from=bio');
		const platform = createWebPlatform(query);
		query.set('from', 'other');
		query.delete('from');
		expect(platform.linkSource).toBe('bio');
	});

	it('keeps the link’s source in memory only, writing nothing to the page’s storage', () => {
		const local = recordingStorage();
		const tab = recordingStorage();
		vi.stubGlobal('window', {
			localStorage: local.store,
			sessionStorage: tab.store,
			navigator: {},
		});
		const platform = createWebPlatform(new URLSearchParams('?from=ad-tiktok'));
		expect(platform.linkSource).toBe('ad-tiktok');
		expect(local.written).toEqual([]);
		expect(tab.written).toEqual([]);
		expect([...local.values(), ...tab.values()].join()).not.toContain('ad-tiktok');
	});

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
