// The account screen's confirmation drawn to HTML, in English and Spanish: the new OBS link's
// question, named by it, with what it means under it, its button and "Cancel"; a way out's question
// in one line, red only for deleting; and drawing it sends nothing.
import { LOCALES, translator, type Locale, type MessageKey, type Session } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AccountConfirm from './AccountConfirm.svelte';

type Ask = ComponentProps<typeof AccountConfirm>['ask'];

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

const textOf = (html: string): string =>
	html
		.replace(/<[^>]*>/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();

const unsent = (): never => {
	throw new Error('nothing is sent before the player confirms');
};

/** The dialog drawn, and what it shows: its name, its description, and its buttons in order. */
function drawn(locale: Locale, ask: Ask) {
	const html = render(AccountConfirm, {
		props: {
			i18n: i18nIn(locale),
			session: { send: unsent, logOut: unsent } satisfies Pick<Session, 'send' | 'logOut'>,
			ask,
			claimBack: () => () => {},
			onCancel: unsent,
			onMade: unsent,
			onMaintenance: unsent,
		},
	}).body.replace(/<!--.*?-->/gs, '');
	const dialog = /<div[^>]*role="alertdialog"[^>]*>/.exec(html)?.[0] ?? '';
	const byId = (id: string | undefined): string | undefined => {
		if (id === undefined) return undefined;
		return textOf(new RegExp(`<p[^>]*id="${id}"[^>]*>([\\s\\S]*?)</p>`).exec(html)?.[1] ?? '');
	};
	const buttons = [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)]
		// The tap outside, which takes no focus, cancels too: the keyboard and a gamepad use Escape and B.
		.filter(([, attributes = '']) => !attributes.includes('tabindex="-1"'))
		.map(([, attributes = '', inner = '']) => ({
			text: textOf(inner),
			danger: /class="[^"]*\bdanger\b/.test(attributes),
		}));
	return {
		name: byId(/aria-labelledby="([^"]*)"/.exec(dialog)?.[1]),
		description: byId(/aria-describedby="([^"]*)"/.exec(dialog)?.[1]),
		paragraphs: [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(([, inner = '']) =>
			textOf(inner),
		),
		buttons,
	};
}

describe.each(LOCALES)('the account screen’s confirmation in %s', (locale) => {
	const t = translator(locale);

	it('asks for a new OBS link, says what it means, and offers it or "Cancel"', () => {
		const shown = drawn(locale, 'obsLink');
		expect(shown.name).toBe(t('account.obsLinkConfirm'));
		expect(shown.description).toBe(t('account.obsLinkMeans'));
		expect(shown.paragraphs).toEqual([t('account.obsLinkConfirm'), t('account.obsLinkMeans')]);
		expect(shown.buttons).toEqual([
			{ text: t('account.obsLink'), danger: false },
			{ text: t('account.cancel'), danger: false },
		]);
	});

	it.each([
		['everywhere', 'account.logOutEverywhereConfirm', 'account.logOutEverywhere', false],
		['delete', 'account.deleteConfirm', 'account.deleteForGood', true],
	] as const satisfies readonly (readonly [Ask, MessageKey, MessageKey, boolean])[])(
		'asks to confirm %s in one line, its button red only for deleting',
		(ask, question, confirm, danger) => {
			const shown = drawn(locale, ask);
			expect(shown.name).toBe(t(question));
			expect(shown.description).toBeUndefined();
			expect(shown.paragraphs).toEqual([t(question)]);
			expect(shown.buttons).toEqual([
				{ text: t(confirm), danger },
				{ text: t('account.cancel'), danger: false },
			]);
		},
	);
});
