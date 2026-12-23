// The providers' buttons drawn to HTML, in English and Spanish: each one its provider's own, with
// its mark and its colors, Google's always saying one of the texts its guidelines allow, even while
// the page leaves, when a line under the button says so; and on every screen that offers them, the
// entry, the account screen and a guest's "Your profile", with each linked account's own mark.
import { LOCALES, translator, UNAVAILABLE, type Locale, type Session } from '@partydita/core';
import {
	WEB_SIGN_IN_PROVIDERS,
	type Me,
	type Provider,
	type WebSignInProvider,
} from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Entry from './Entry.svelte';
import LinkedAccounts from './LinkedAccounts.svelte';
import { BUTTON_MARKS } from './marks/marks';
import GuestNotice from './profile/GuestNotice.svelte';
import ProviderButton from './ProviderButton.svelte';
import { PROVIDER_BUTTON_TEXTS, PROVIDER_NAMES, type ProviderAction } from './providers';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

const draw = <Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props,
): string => render(component, { props }).body.replace(/<!--.*?-->/gs, '');

const textOf = (html: string): string =>
	html
		.replace(/<[^>]*>/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();

interface Drawn {
	/** Its provider, by its class. */
	readonly provider: string | undefined;
	readonly leaving: boolean;
	/** Its mark's file. */
	readonly mark: string | undefined;
	/** What it says. */
	readonly text: string;
	/** The line under it. */
	readonly status: string;
}

/** Each provider's button the HTML draws, in order. */
const buttonsIn = (html: string): Drawn[] =>
	[
		...html.matchAll(
			/<button[^>]*class="([^"]*)"[^>]*>((?:(?!<button)[\s\S])*?)<\/button>\s*<p[^>]*class="opening[^"]*"[^>]*>([\s\S]*?)<\/p>/g,
		),
	].map(([, classes = '', inner = '', status = '']) => ({
		provider: classes.split(/\s+/).find((name) => name === 'google' || name === 'discord'),
		leaving: classes.split(/\s+/).includes('leaving'),
		mark: /<img[^>]*class="mark[^"]*"[^>]*src="([^"]*)"/.exec(inner)?.[1],
		text: textOf(inner),
		status: textOf(status),
	}));

/**
 * The marks beside the linked accounts' names, in order: each one's file, and whether it's drawn as
 * Google's round icon button.
 */
const rowMarksIn = (html: string) =>
	[
		...html.matchAll(
			/class="logo( round)?[^"]*"[^>]*?(?:src="([^"]*)"[^>]*>|>\s*<img[^>]*src="([^"]*)")/g,
		),
	].map(([, round, own, inner]) => ({ src: own ?? inner, round: round !== undefined }));

/** Discord's symbol as it is, and Google's G, its button's own, in its round icon button. */
const DISCORD_ROW = { src: BUTTON_MARKS.discord, round: false };
const GOOGLE_ROW = { src: BUTTON_MARKS.google, round: true };

const leavingNever = async () => ({ kind: 'leaving' }) as const;

describe.each(LOCALES)('a provider’s button, in %s', (locale) => {
	const t = translator(locale);
	const i18n = i18nIn(locale);
	const says = (provider: WebSignInProvider, action: ProviderAction) =>
		t(PROVIDER_BUTTON_TEXTS[provider][action], { provider: t(PROVIDER_NAMES[provider]) });
	const button = (provider: WebSignInProvider, action: ProviderAction, leaving = false) =>
		buttonsIn(draw(ProviderButton, { i18n, provider, action, leaving, onclick() {} }));

	it('is Google’s own: its G and its text', () => {
		for (const action of ['continue', 'signIn', 'link'] as const) {
			expect(button('google', action)).toEqual([
				{
					provider: 'google',
					leaving: false,
					mark: BUTTON_MARKS.google,
					text: says('google', action),
					status: '',
				},
			]);
		}
	});

	it('is Discord’s own: its symbol and what the press does', () => {
		for (const action of ['continue', 'signIn', 'link'] as const) {
			expect(button('discord', action)).toEqual([
				{
					provider: 'discord',
					leaving: false,
					mark: BUTTON_MARKS.discord,
					text: says('discord', action),
					status: '',
				},
			]);
		}
	});

	it('keeps its text while the page leaves, and says so under it', () => {
		for (const provider of WEB_SIGN_IN_PROVIDERS) {
			const [drawn] = button(provider, 'continue', true);
			expect(drawn?.leaving).toBe(true);
			expect(drawn?.text).toBe(says(provider, 'continue'));
			expect(drawn?.status).toBe(t('entry.opening', { provider: t(PROVIDER_NAMES[provider]) }));
		}
	});
});

describe.each(LOCALES)('the providers’ buttons on every screen, in %s', (locale) => {
	const t = translator(locale);
	const i18n = i18nIn(locale);
	const name = (provider: Provider) => t(PROVIDER_NAMES[provider]);
	const button = (provider: WebSignInProvider, action: ProviderAction): Drawn => ({
		provider,
		leaving: false,
		mark: BUTTON_MARKS[provider],
		text: t(PROVIDER_BUTTON_TEXTS[provider][action], { provider: name(provider) }),
		status: '',
	});
	const session = { replaceWith: () => {} } as unknown as Pick<Session, 'replaceWith'>;
	const accounts = (signIn: boolean, ...linked: Provider[]) =>
		draw(LinkedAccounts, {
			i18n,
			session,
			me: {
				user: {
					id: 'p-luna',
					name: 'Luna',
					kind: linked.length > 0 ? 'user' : 'guest',
					avatar: null,
					character: null,
					level: 4,
				},
				avatar: { choice: 'initial', photos: [] },
				accounts: linked.map((provider) => ({ provider })),
			} satisfies Me,
			signInWith: signIn ? leavingNever : undefined,
			signInFailure: undefined,
			pickUpAgain: undefined,
			claimBack: () => () => {},
			showQuestion() {},
			onAccountsChanged() {},
			onMaintenance() {},
		});

	it('shows them on the entry, where the page can go to a provider', () => {
		const entry = (signIn: boolean) =>
			draw(Entry, {
				i18n,
				withLaterTexts: (load) => load,
				session,
				arrival: { platform: 'web' },
				invited: undefined,
				openPage: undefined,
				top: 0,
				signInWith: signIn ? leavingNever : undefined,
				signInFailure: undefined,
				pickUpAgain: undefined,
				onMaintenance() {},
				onOutdated() {},
				relaunch: UNAVAILABLE,
			});
		expect(buttonsIn(entry(true))).toEqual(
			WEB_SIGN_IN_PROVIDERS.map((provider) => button(provider, 'continue')),
		);
		expect(buttonsIn(entry(false))).toEqual([]);
	});

	it('shows a guest them on the account screen', () => {
		expect(buttonsIn(accounts(true))).toEqual(
			WEB_SIGN_IN_PROVIDERS.map((provider) => button(provider, 'signIn')),
		);
		expect(buttonsIn(accounts(false))).toEqual([]);
	});

	it('shows each linked account with its own mark, and the one to link as its button', () => {
		const discordOnly = accounts(true, 'discord');
		expect(rowMarksIn(discordOnly)).toEqual([DISCORD_ROW]);
		expect(textOf(discordOnly)).toContain(name('discord'));
		expect(buttonsIn(discordOnly)).toEqual([button('google', 'link')]);
		const googleOnly = accounts(true, 'google');
		expect(rowMarksIn(googleOnly)).toEqual([GOOGLE_ROW]);
		expect(buttonsIn(googleOnly)).toEqual([button('discord', 'link')]);
		const both = accounts(true, 'discord', 'google');
		expect(rowMarksIn(both)).toEqual([DISCORD_ROW, GOOGLE_ROW]);
		expect(buttonsIn(both)).toEqual([]);
		// Where the page can't leave, they're only listed, each still with its mark.
		const listed = accounts(false, 'discord', 'google');
		expect(rowMarksIn(listed)).toEqual([DISCORD_ROW, GOOGLE_ROW]);
		expect(buttonsIn(listed)).toEqual([]);
	});

	it('shows a guest them on "Your profile"', () => {
		const notice = (signIn: boolean) =>
			draw(GuestNotice, {
				i18n,
				signInWith: signIn ? leavingNever : undefined,
				onMaintenance() {},
			});
		expect(buttonsIn(notice(true))).toEqual(
			WEB_SIGN_IN_PROVIDERS.map((provider) => button(provider, 'signIn')),
		);
		expect(buttonsIn(notice(false))).toEqual([]);
	});
});
