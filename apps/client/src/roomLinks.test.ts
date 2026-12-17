import {
	LOCALES,
	translator,
	UNAVAILABLE,
	type Capability,
	type Invite,
	type Locale,
	type RoomInvite,
} from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { roomInvites, roomLinker } from './roomLinks';

// Discord's proxy, where the page runs inside the Activity, serves nothing outside it.
const PROXY = 'https://123.discordsays.com';

describe('roomLinker', () => {
	it('links to the room at the site’s public origin, not the page’s own', () => {
		const link = roomLinker('https://dev.partydita.com', PROXY);
		expect(link('ABCD', 'es')).toBe('https://dev.partydita.com/?room=ABCD&lang=es&from=invite');
	});

	it('keeps only the origin of the site’s setting', () => {
		const link = roomLinker('https://partydita.com/somewhere/', PROXY);
		expect(link('ABCD', 'en')).toBe('https://partydita.com/?room=ABCD&lang=en&from=invite');
	});

	it('links at the page’s own origin where the build has no valid site origin', () => {
		for (const site of [undefined, '', 'not a url']) {
			const link = roomLinker(site, 'http://localhost:5173');
			expect(link('WXYZ', 'en')).toBe('http://localhost:5173/?room=WXYZ&lang=en&from=invite');
		}
	});
});

describe('roomInvites', () => {
	const SITE = 'https://partydita.com';

	/**
	 * A platform's invite that records each room it's asked to invite to, and where it invites by
	 * the room's link, each link it copies alone.
	 */
	function recording({ byLink = true }: { byLink?: boolean } = {}) {
		const rooms: RoomInvite[] = [];
		const links: string[] = [];
		const invite: Capability<Invite> = {
			available: true,
			toRoom: (room) => {
				rooms.push(room);
				return Promise.resolve('shared');
			},
			linkCopy: byLink
				? {
						available: true,
						copy: (link) => {
							links.push(link);
							return Promise.resolve(true);
						},
					}
				: UNAVAILABLE,
		};
		return { invite, rooms, links };
	}

	/** The translations in `locale`, which the test switches as a player would. */
	function i18nIn(locale: Locale) {
		const i18n = {
			locale,
			t: translator(locale),
			setLocale(next: Locale) {
				i18n.locale = next;
				i18n.t = translator(next);
			},
		};
		return i18n;
	}

	it.each(LOCALES)(
		'invites with the room’s line in %s and its link at the site’s public origin',
		async (locale) => {
			const { invite, rooms } = recording();
			const { invite: inviteTo } = roomInvites(invite, roomLinker(SITE, PROXY), i18nIn(locale));
			await expect(inviteTo?.('KMRT')).resolves.toBe('shared');
			expect(rooms).toEqual([
				{
					code: 'KMRT',
					link: `${SITE}/?room=KMRT&lang=${locale}&from=invite`,
					message: translator(locale)('room.inviteMessage', { code: 'KMRT' }),
				},
			]);
		},
	);

	it('follows the language on screen as the player switches it', async () => {
		const { invite, rooms } = recording();
		const i18n = i18nIn('en');
		const { invite: inviteTo, linkTo } = roomInvites(invite, roomLinker(SITE, PROXY), i18n);
		i18n.setLocale('es');
		await inviteTo?.('KMRT');
		expect(rooms[0]?.message).toBe(translator('es')('room.inviteMessage', { code: 'KMRT' }));
		expect(rooms[0]?.link).toBe(`${SITE}/?room=KMRT&lang=es&from=invite`);
		expect(linkTo('KMRT')).toBe(`${SITE}/?room=KMRT&lang=es&from=invite`);
	});

	it('gives the QR code the link the invite sends', async () => {
		const { invite, rooms } = recording();
		const { invite: inviteTo, linkTo } = roomInvites(invite, roomLinker(SITE, PROXY), i18nIn('en'));
		await inviteTo?.('ZQWD');
		expect(linkTo('ZQWD')).toBe(rooms[0]?.link);
	});

	it('has no invite where the platform has none, and still the room’s link', () => {
		const { invite, copyLink, linkTo } = roomInvites(
			UNAVAILABLE,
			roomLinker(SITE, PROXY),
			i18nIn('en'),
		);
		expect(invite).toBeUndefined();
		expect(copyLink).toBeUndefined();
		expect(linkTo('KMRT')).toBe(`${SITE}/?room=KMRT&lang=en&from=invite`);
	});

	it('copies the link the invite sends alone, in the language on screen, and nothing else', async () => {
		const { invite, rooms, links } = recording();
		const i18n = i18nIn('en');
		const { copyLink, linkTo } = roomInvites(invite, roomLinker(SITE, PROXY), i18n);
		i18n.setLocale('es');
		await expect(copyLink?.('KMRT')).resolves.toBe(true);
		expect(links).toEqual([`${SITE}/?room=KMRT&lang=es&from=invite`]);
		expect(links[0]).toBe(linkTo('KMRT'));
		expect(rooms).toEqual([]);
	});

	it('has no copy of the link where the platform’s invite is its own', () => {
		const { invite } = recording({ byLink: false });
		const ways = roomInvites(invite, roomLinker(SITE, PROXY), i18nIn('en'));
		expect(ways.invite).toBeDefined();
		expect(ways.copyLink).toBeUndefined();
	});
});
