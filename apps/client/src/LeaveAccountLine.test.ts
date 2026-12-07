// The account screen's way out drawn to HTML, in English and Spanish: where the platform has an
// entry, an account logs out there; where the platform signs the player in with its own account,
// a line says where logging out would be instead; and a guest gets neither. Drawing it does nothing.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { AccountKind } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import LeaveAccount from './LeaveAccount.svelte';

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
	throw new Error('drawing the way out does nothing');
};

/** What the way out shows, in order: each line's text and each button's. */
function shown(locale: Locale, kind: AccountKind, entry: boolean): string[] {
	const html = render(LeaveAccount, {
		props: {
			i18n: i18nIn(locale),
			session: { logOut: unexpected },
			kind,
			entry,
			onAsk: unexpected,
		},
	}).body.replace(/<!--.*?-->/gs, '');
	return [...html.matchAll(/<(p|button)[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , inner = '']) =>
		textOf(inner),
	);
}

describe.each(LOCALES)('the account screen’s way out in %s', (locale) => {
	const t = translator(locale);

	it('lets an account log out where the platform has an entry, with no line', () => {
		expect(shown(locale, 'user', true)).toEqual([
			t('account.switchAccount'),
			t('account.logOut'),
			t('account.logOutEverywhere'),
			t('account.delete'),
		]);
	});

	it('says where logging out would be where the platform signs the player in by itself', () => {
		expect(shown(locale, 'user', false)).toEqual([
			t('account.inActivity'),
			t('account.logOutEverywhere'),
			t('account.delete'),
		]);
	});

	it('says nothing of it to a guest, anywhere', () => {
		for (const entry of [true, false]) {
			expect(shown(locale, 'guest', entry)).toEqual([t('account.delete')]);
		}
	});
});
