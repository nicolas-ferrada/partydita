// The account screen's confirmation drawn to HTML, in English and Spanish: a way out's question,
// which names it, and what it means, which describes it, its button, in the danger look only for
// deleting, and "Cancel"; and drawing it sends nothing.
import { LOCALES, translator, type Locale, type MessageKey, type Session } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AccountConfirm from './AccountConfirm.svelte';

type Ask = ComponentProps<typeof AccountConfirm>['ask'];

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
			onDeleted: unsent,
			onMaintenance: unsent,
		},
	}).body.replace(/<!--.*?-->/gs, '');
	const dialog = /<div[^>]*role="alertdialog"[^>]*>/.exec(html)?.[0] ?? '';
	const byId = (id: string | undefined): string | undefined => {
		if (id === undefined) return undefined;
		const found = new RegExp(`<(\\w+)[^>]*id="${id}"[^>]*>([\\s\\S]*?)</\\1>`).exec(html);
		return textOf(found?.[2] ?? '');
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

	it.each([
		[
			'everywhere',
			'account.logOutEverywhereTitle',
			'account.logOutEverywhereConfirm',
			'account.logOutEverywhere',
			false,
		],
		['delete', 'account.deleteTitle', 'account.deleteConfirm', 'account.deleteForGood', true],
	] as const satisfies readonly (readonly [Ask, MessageKey, MessageKey, MessageKey, boolean])[])(
		'asks to confirm %s with its question and what it means, its button danger only for deleting',
		(ask, question, means, confirm, danger) => {
			const shown = drawn(locale, ask);
			expect(shown.name).toBe(t(question));
			expect(shown.description).toBe(t(means));
			expect(shown.paragraphs).toEqual([t(means)]);
			expect(shown.buttons).toEqual([
				{ text: t(confirm), danger },
				{ text: t('account.cancel'), danger: false },
			]);
		},
	);
});
