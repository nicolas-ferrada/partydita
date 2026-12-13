// The account screen drawn to HTML, in English and Spanish: at its foot, last, the terms of use and
// the privacy notice, each linking its page in the language on screen, whatever the account's
// answer; and drawing it sends nothing.
import { LOCALES, translator, UNAVAILABLE, type Locale, type Session } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AccountScreen from './AccountScreen.svelte';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

const unexpected = (): never => {
	throw new Error('drawing the screen does nothing');
};

function drawn(locale: Locale): string {
	return render(AccountScreen, {
		props: {
			i18n: i18nIn(locale),
			withLaterTexts: (load) => load,
			session: {
				send: unexpected,
				replaceWith: unexpected,
				logOut: unexpected,
			} satisfies Pick<Session, 'send' | 'replaceWith' | 'logOut'>,
			entry: true,
			signInWith: undefined,
			signInFailure: undefined,
			pickUpAgain: undefined,
			claimBack: () => () => {},
			openPage: unexpected,
			version: { checkNow: unexpected },
			relaunch: UNAVAILABLE,
			onClose: unexpected,
			onDeleted: unexpected,
			onMaintenance: unexpected,
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

describe.each(LOCALES)('the account screen in %s', (locale) => {
	const t = translator(locale);

	it('ends with the terms of use and the privacy notice, in the language on screen', () => {
		const html = drawn(locale);
		// What the sheet holds, which ends its body, before its fade.
		const panel =
			/<div class="sheet[^"]*"[^>]*role="dialog"[^>]*>([\s\S]*)<\/div>\s*<div class="more[^"]*"><\/div>\s*<\/div>/.exec(
				html,
			)?.[1];
		const foot = /<ul class="links[^"]*">([\s\S]*?)<\/ul>\s*$/.exec(panel ?? '')?.[1] ?? '';
		// Each link's name, and that it opens a new tab as its description.
		const links = [
			...foot.matchAll(
				/<a[^>]* href="([^"]*)" target="_blank" rel="noopener" aria-describedby="([^"]*)"[^>]*>([^<]*)<\/a><span id="\2" hidden[^>]*>([^<]*)<\/span>/g,
			),
		].map(([, page, , name = '', hint = '']) => ({ page, name: name.trim(), hint: hint.trim() }));
		expect(links).toEqual([
			{ page: `/terms?lang=${locale}`, name: t('legal.terms'), hint: t('legal.newTab') },
			{ page: `/privacy?lang=${locale}`, name: t('legal.privacy'), hint: t('legal.newTab') },
		]);
	});
});
