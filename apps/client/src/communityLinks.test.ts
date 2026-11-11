import { UNAVAILABLE } from '@partydita/core';
import { describe, expect, it, vi } from 'vitest';
import { COMMUNITY_INVITE, communityLinks, followLink, installLink } from './communityLinks';

describe('installLink', () => {
	it('is Discord’s install link for the build’s app', () => {
		expect(installLink('1290000000000000001')).toBe(
			'https://discord.com/oauth2/authorize?client_id=1290000000000000001',
		);
		expect(installLink(' 1290000000000000001\n')).toBe(
			'https://discord.com/oauth2/authorize?client_id=1290000000000000001',
		);
	});

	it('is none where the build has no app, or an id that isn’t Discord’s', () => {
		expect(installLink(undefined)).toBeUndefined();
		expect(installLink('')).toBeUndefined();
		expect(installLink('abc&scope=bot')).toBeUndefined();
	});
});

describe('communityLinks', () => {
	it('opens them through the platform where it opens links', () => {
		const open = vi.fn();
		const links = communityLinks({ available: true, open }, '1290000000000000001');
		expect(links.invite).toBe(COMMUNITY_INVITE);
		expect(links.install).toBe(installLink('1290000000000000001'));
		links.open?.(COMMUNITY_INVITE);
		expect(open).toHaveBeenCalledWith(COMMUNITY_INVITE);
	});

	it('leaves them plain links where they open by themselves', () => {
		const links = communityLinks(UNAVAILABLE, undefined);
		expect(links.open).toBeUndefined();
		expect(links.install).toBeUndefined();
	});

	it('keeps the invite a link into Discord', () => {
		expect(new URL(COMMUNITY_INVITE).hostname).toBe('discord.gg');
	});
});

describe('followLink', () => {
	const press = () => new Event('click', { cancelable: true });

	it('opens it through the platform at once, in place of the link', () => {
		const open = vi.fn();
		const event = press();
		followLink(event, COMMUNITY_INVITE, open);
		expect(open).toHaveBeenCalledWith(COMMUNITY_INVITE);
		expect(event.defaultPrevented).toBe(true);
	});

	it('leaves the link to open itself where the platform doesn’t', () => {
		const event = press();
		followLink(event, COMMUNITY_INVITE, undefined);
		expect(event.defaultPrevented).toBe(false);
	});
});
