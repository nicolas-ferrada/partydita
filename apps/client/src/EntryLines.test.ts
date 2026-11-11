// The entry drawn to HTML, in English and Spanish: on a page on its way to the account screen, the
// line that says so over the providers' buttons, only where there are any. Drawing it sends
// nothing.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Entry from './Entry.svelte';

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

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
	{ providers = true, toAccount = false }: { providers?: boolean; toAccount?: boolean },
) {
	const html = render(Entry, {
		props: {
			i18n: i18nIn(locale),
			session: { replaceWith: unexpected },
			openPage: undefined,
			top: 0,
			signInWith: providers ? leavingNever : undefined,
			signInFailure: undefined,
			pickUpAgain: undefined,
			toAccount,
			onMaintenance: unexpected,
			onOutdated: unexpected,
		},
	}).body.replace(/<!--.*?-->/gs, '');
	// What comes between the word "or" and the providers' buttons.
	const beforeButtons = /<p class="or[^"]*">[\s\S]*?<\/p>([\s\S]*?)<div class="providers/.exec(
		html,
	);
	return {
		html,
		beforeButtons: beforeButtons ? textOf(beforeButtons[1] ?? '') : undefined,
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
});
