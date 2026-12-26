// The entry drawn to HTML, in English and Spanish: on a page on its way to the account screen, the
// line that says so over the providers' buttons, only where there are any; once the player deleted
// their account, the line that says it's done, under the heading; and the brand's logo over the
// title, the same title card on a phone and a computer, marked where a phone shows it too. Opened
// by an ad's or a social profile's link, it offers "Play" and no accounts. Drawing it sends nothing.
import { LOCALES, translator, UNAVAILABLE, type Locale } from '@partydita/core';
import { arrivalFrom } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Entry from './Entry.svelte';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

const textOf = (html: string): string =>
	html
		.replace(/<[^>]*>/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();

const unexpected = (): never => {
	throw new Error('drawing the entry does nothing');
};

const leavingNever = () => new Promise<never>(() => {});

/** The entry drawn, and what it says between the word "or" and the providers' buttons. */
function drawn(
	locale: Locale,
	{
		providers = true,
		toAccount = false,
		deleted = false,
		invited,
		friends = false,
		from,
	}: {
		providers?: boolean;
		toAccount?: boolean;
		deleted?: boolean;
		invited?: string | undefined;
		/** Whether it offers the way with friends. */
		friends?: boolean;
		/** The source of the link that opened the page. */
		from?: string | undefined;
	},
) {
	const html = render(Entry, {
		props: {
			i18n: i18nIn(locale),
			withLaterTexts: (load) => load,
			session: { replaceWith: unexpected },
			arrival: arrivalFrom('web', from),
			chooseStart: friends ? () => {} : undefined,
			openPage: undefined,
			top: 0,
			invited,
			signInWith: providers ? leavingNever : undefined,
			signInFailure: undefined,
			pickUpAgain: undefined,
			toAccount,
			deleted,
			onMaintenance: unexpected,
			onOutdated: unexpected,
			relaunch: UNAVAILABLE,
		},
	}).body.replace(/<!--.*?-->/gs, '');
	const status = [...html.matchAll(/<p[^>]*role="status"[^>]*>([\s\S]*?)<\/p>/g)]
		.map(([, inner = '']) => textOf(inner))
		.filter((text) => text !== '');
	// What comes between the word "or" and the providers' buttons.
	const beforeButtons = /<p class="or[^"]*">[\s\S]*?<\/p>([\s\S]*?)<div class="providers/.exec(
		html,
	);
	const heading = html.indexOf('</h2>');
	return {
		html,
		status,
		beforeButtons: beforeButtons ? textOf(beforeButtons[1] ?? '') : undefined,
		/** Where `text` starts, after the heading or not. */
		afterHeading: (text: string) => heading >= 0 && html.indexOf(text) > heading,
	};
}

describe.each(LOCALES)('the entry in %s', (locale) => {
	const t = translator(locale);

	it('says over the providers’ buttons that their sign-in goes on to the account screen', () => {
		expect(drawn(locale, { toAccount: true }).beforeButtons).toBe(t('entry.toAccount'));
	});

	it('says nothing over them otherwise', () => {
		expect(drawn(locale, {}).beforeButtons).toBe('');
	});

	it('says nothing of the account screen where there are no providers’ buttons', () => {
		const entry = drawn(locale, { providers: false, toAccount: true });
		expect(entry.beforeButtons).toBeUndefined();
		expect(textOf(entry.html)).not.toContain(t('entry.toAccount'));
	});

	it('says under the heading that the account was deleted, once it was', () => {
		const entry = drawn(locale, { deleted: true });
		expect(entry.status).toEqual([t('entry.deleted')]);
		expect(entry.afterHeading(t('entry.deleted'))).toBe(true);
		expect(drawn(locale, {}).status).toEqual([]);
	});

	it('draws the brand’s logo over the title, which a phone shows only where a room’s link invites', () => {
		for (const invited of [undefined, 'KMRT']) {
			const { html } = drawn(locale, { invited });
			const brand =
				/<div class="brand([^"]*)"[^>]*><img class="logo title[^"]*"[^>]*alt="([^"]+)"/.exec(html);
			expect(brand?.[2]).toBe(t('app.name'));
			expect(brand?.[1]?.includes('invited')).toBe(invited !== undefined);
			expect(html.indexOf('class="brand')).toBeLessThan(html.indexOf('<h2'));
			expect(html).toMatch(/class="sheet[^"]* card/);
		}
	});

	it('offers no accounts where an ad’s or a social profile’s link opened it, and “Play” as before', () => {
		for (const from of ['ad-ig', 'ad-tiktok', 'bio-ig', 'bio-yt']) {
			const { html } = drawn(locale, { friends: true, from });
			const text = textOf(html);
			expect(html).not.toContain('class="accounts');
			expect(html).not.toContain('class="providers');
			expect(html).not.toContain('role="switch"');
			expect(text).not.toContain(t('entry.or'));
			expect(text).toContain(t('entry.play'));
			expect(text).toContain(t('entry.createRoom'));
			expect(text).toContain(t('room.haveCode'));
		}
	});

	it('offers them, with their switch, where any other link opened it, or none did', () => {
		for (const from of [undefined, 'invite', 'discord-server', 'streamer', 'bio']) {
			const { html, beforeButtons } = drawn(locale, { friends: true, from });
			expect(html).toContain('class="accounts');
			expect(html.match(/role="switch"/g)).toHaveLength(1);
			expect(beforeButtons).toBe(t('entry.withFriends'));
		}
	});
});
