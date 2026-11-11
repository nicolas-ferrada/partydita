// Whether the entry shows and which room it says the player was invited to; and the entry drawn
// to HTML, which says so between the sign and the title, and nothing of a room without a link.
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
	signIn: { available: true, authorize: async () => ({ kind: 'declined' }) },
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
		expect(invitedRoom({ kind: 'none' })).toBeUndefined();
		expect(invitedRoom({ kind: 'finding', way: 'code', code: 'KMRT' })).toBeUndefined();
	});
});

describe('the entry drawn', () => {
	const unexpected = (): never => {
		throw new Error('drawing the entry does nothing');
	};

	/** The entry as HTML, in `locale`, invited to the room `invited` names, if any. */
	function entryIn(locale: Locale, invited: string | undefined): string {
		const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
		return render(Entry, {
			props: {
				i18n,
				session: { replaceWith: unexpected },
				invited,
				openPage: undefined,
				top: 0,
				signInWith: undefined,
				signInFailure: undefined,
				pickUpAgain: undefined,
				onMaintenance: unexpected,
				onOutdated: unexpected,
			},
		}).body.replace(/<!--.*?-->/gs, '');
	}

	/** The entry's own element's opening tag. */
	const sectionOf = (html: string): string => /<section[^>]*>/.exec(html)?.[0] ?? '';

	it.each(LOCALES)(
		'says which room a link invites the player to, over the title, in %s',
		(locale) => {
			const t = translator(locale);
			const html = entryIn(locale, 'KMRT');
			const line = /<p id="([^"]+)" class="invited[^"]*">([^<]*)<\/p>/.exec(html);
			const said = line?.[2] ?? '?';
			expect(said).toBe(t('entry.invited', { code: 'KMRT' }));
			expect(html.indexOf(t('app.name'))).toBeLessThan(html.indexOf(said));
			expect(html.indexOf(said)).toBeLessThan(html.indexOf(t('entry.title')));
			expect(sectionOf(html)).toContain(`aria-describedby="${line?.[1] ?? '?'}"`);
		},
	);

	it.each(LOCALES)('says nothing of a room without a link, in %s', (locale) => {
		const html = entryIn(locale, undefined);
		expect(html).not.toContain('class="invited');
		expect(sectionOf(html)).not.toContain('aria-describedby');
		expect(html).toContain(translator(locale)('entry.title'));
	});
});
