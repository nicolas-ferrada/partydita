// Whether the entry shows and which room it says the player was invited to; and the entry drawn
// to HTML, whose title says so, and asks what to call the player without a link, where it offers a
// room with friends under "Play", and to a provider's sign-in by a switch, which a link's entry
// doesn't.
import {
	LOCALES,
	translator,
	UNAVAILABLE,
	type Locale,
	type Platform,
	type SessionState,
} from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Entry from './Entry.svelte';
import { hasEntry, invitedRoom, showsEntry } from './entry';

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
	signIn: {
		available: true,
		authorize: async () => ({ kind: 'declined' }),
		account: UNAVAILABLE,
	},
	redirect: UNAVAILABLE,
};

const SIGNED_IN: SessionState = {
	user: { id: 'id', name: 'Luna', kind: 'guest', avatar: null, character: null, level: 1 },
	claims: { aud: 'session', sub: 'id', name: 'Luna', kind: 'guest', exp: 1_784_000_000 },
	consent: true,
};

describe('hasEntry', () => {
	it('says whether a player with no session signs in on an entry', () => {
		expect(hasEntry(WITH_ENTRY)).toBe(true);
		expect(hasEntry(WITHOUT_ENTRY)).toBe(false);
		expect(hasEntry(UNAVAILABLE)).toBe(false);
	});
});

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

describe('invitedRoom', () => {
	it('names the room the page’s link invites the player to, while it waits for them', () => {
		expect(invitedRoom({ kind: 'waiting', code: 'KMRT' })).toBe('KMRT');
	});

	it('names none without a link, or once that way in has gone', () => {
		expect(invitedRoom({ kind: 'waiting' })).toBeUndefined();
		expect(invitedRoom({ kind: 'failed', failure: 'room.serversFull' })).toBeUndefined();
		expect(invitedRoom({ kind: 'finding', way: 'code', code: 'KMRT' })).toBeUndefined();
	});
});

describe('the entry drawn', () => {
	const unexpected = (): never => {
		throw new Error('drawing the entry does nothing');
	};

	/** What the providers' sign-in gives the entry besides, where the platform has one. */
	interface Providers {
		readonly toAccount?: boolean;
		readonly friendsChosen?: boolean;
	}

	/**
	 * The entry as HTML, in `locale`, invited to the room `invited` names, if any, with its way with
	 * friends where the app gives it one, and the providers' buttons where `providers` says.
	 */
	function entryIn(
		locale: Locale,
		invited: string | undefined,
		withFriends = true,
		providers?: Providers,
	): string {
		const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
		return render(Entry, {
			props: {
				i18n,
				withLaterTexts: (load) => load,
				session: { replaceWith: unexpected },
				arrival: { platform: 'web' },
				invited,
				openPage: undefined,
				top: 0,
				signInWith: providers && unexpected,
				signInFailure: undefined,
				pickUpAgain: undefined,
				onMaintenance: unexpected,
				onOutdated: unexpected,
				relaunch: UNAVAILABLE,
				chooseStart: withFriends ? unexpected : undefined,
				...providers,
			},
		}).body.replace(/<!--.*?-->/gs, '');
	}

	/** The buttons' words, in the order they show. */
	const buttonsOf = (html: string): string[] =>
		[...html.matchAll(/<button[^>]*>(?:<svg[^>]*>.*?<\/svg>)?\s*([^<]*?)\s*<\/button>/gs)].map(
			([, words]) => words ?? '',
		);

	/** The consent's line, its links' tags left out. */
	const consentOf = (html: string): string =>
		(/<p class="consent[^"]*"[^>]*>(.*?)<\/p>/s.exec(html)?.[1] ?? '').replace(/<[^>]+>/g, '');

	it.each(LOCALES)(
		'offers a room of their own, and a friend’s by its code, under "Play" without a link, the consent naming what gets in, in %s',
		(locale) => {
			const t = translator(locale);
			const html = entryIn(locale, undefined);
			const buttons = buttonsOf(html);
			const play = buttons.indexOf(t('entry.play'));
			expect(play).toBeGreaterThan(-1);
			expect(buttons.slice(play + 1, play + 3)).toEqual([
				t('entry.createRoom'),
				t('room.haveCode'),
			]);
			// The code's field, only once asked for.
			expect(html).not.toContain(t('room.code'));
			const consent = consentOf(html);
			expect(consent).toContain(
				t('entry.playOrFriends', { play: t('entry.play'), friends: t('entry.createRoom') }),
			);
			// Both that get in are described by what pressing them accepts.
			const accepting = /aria-describedby="([^"]+-accepting)"/.exec(html)?.[1];
			expect(accepting).toBeDefined();
			expect(html.split(`aria-describedby="${accepting}"`)).toHaveLength(3);
		},
	);

	it.each(LOCALES)('offers no room with friends on a link’s entry, in %s', (locale) => {
		const t = translator(locale);
		const html = entryIn(locale, 'KMRT');
		expect(buttonsOf(html)).not.toContain(t('entry.createRoom'));
		expect(buttonsOf(html)).not.toContain(t('room.haveCode'));
		expect(consentOf(html)).not.toContain(t('entry.createRoom'));
		expect(consentOf(html)).toContain(t('entry.play'));
	});

	it('offers no room with friends where the app gives the entry no way to one', () => {
		const t = translator('en');
		expect(buttonsOf(entryIn('en', undefined, false))).not.toContain(t('entry.createRoom'));
	});

	/** The providers' switch to the way with friends, the words that name it and whether it's on. */
	const friendsSwitchOf = (html: string): { name: string; on: boolean } | undefined => {
		const button = /<button[^>]*role="switch"[^>]*>/.exec(html)?.[0];
		if (button === undefined) return undefined;
		const labelledBy = /aria-labelledby="([^"]+)"/.exec(button)?.[1] ?? '';
		const name = new RegExp(`id="${labelledBy}"[^>]*>([^<]*)<`).exec(html)?.[1] ?? '';
		return { name, on: button.includes('aria-checked="true"') };
	};

	it.each(LOCALES)(
		'offers the way with friends to a provider’s sign-in too, by a switch over its buttons, off, in %s',
		(locale) => {
			const t = translator(locale);
			const html = entryIn(locale, undefined, true, {});
			expect(friendsSwitchOf(html)).toEqual({ name: t('entry.withFriends'), on: false });
			// Over the providers' buttons, which its press goes by.
			expect(html.indexOf('role="switch"')).toBeLessThan(
				html.indexOf(t('entry.continueWith', { provider: t('provider.discord') })),
			);
		},
	);

	it('starts the switch on where the tab’s last press chose the way with friends', () => {
		const html = entryIn('en', undefined, true, { friendsChosen: true });
		expect(friendsSwitchOf(html)?.on).toBe(true);
	});

	it('offers no switch on a link’s entry, on the way to the account screen, nor without the way', () => {
		expect(friendsSwitchOf(entryIn('en', 'KMRT', true, {}))).toBeUndefined();
		expect(friendsSwitchOf(entryIn('en', undefined, true, { toAccount: true }))).toBeUndefined();
		expect(friendsSwitchOf(entryIn('en', undefined, false, {}))).toBeUndefined();
		// Nor where the platform signs in with no provider.
		expect(friendsSwitchOf(entryIn('en', undefined))).toBeUndefined();
	});

	/** The entry's title: the sheet's heading, which names it. */
	const titleOf = (html: string): string => /<h2[^>]*>([^<]*)<\/h2>/.exec(html)?.[1] ?? '';

	it.each(LOCALES)('says in its title which room a link invites the player to, in %s', (locale) => {
		const t = translator(locale);
		const html = entryIn(locale, 'KMRT');
		expect(titleOf(html)).toBe(t('entry.invited', { code: 'KMRT' }));
		// In place of the question, which the field's label asks as well.
		expect(html).not.toContain(t('entry.title'));
	});

	it.each(LOCALES)('asks what to call the player without a link, in %s', (locale) => {
		const t = translator(locale);
		const html = entryIn(locale, undefined);
		expect(titleOf(html)).toBe(t('entry.title'));
		expect(html).not.toContain(t('entry.invited', { code: 'KMRT' }).replace('KMRT', ''));
	});
});
