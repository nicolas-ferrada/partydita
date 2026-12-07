// The ways into a room where home couldn't come, drawn to HTML: "Try again", the main action,
// "or", and the code's field with "Join" beside it, a lesser action; why home couldn't come, or
// why the last stay ended, in every language the app ships, read out as it shows; and a code that
// isn't one, said under its field.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { ROOM_CODE_LENGTH } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import JoinRoom from './JoinRoom.svelte';
import type { RoomsState } from './rooms';

/** The ways in as HTML, standing as `standing` says, and no comments. */
function waysIn(
	locale: Locale,
	standing: Extract<RoomsState, { kind: 'failed' | 'finding' }> = {
		kind: 'failed',
		failure: 'room.serversFull',
	},
): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(JoinRoom, {
		props: {
			i18n,
			standing,
			onRetry() {},
			onJoin: async () => {},
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** What the ways' alert under them all says, as text. */
const alertOf = (html: string): string =>
	/<div class="failure[^"]*" role="alert">(.*?)<\/div>/s
		.exec(html)?.[1]
		?.replace(/<[^>]+>/g, '')
		.trim() ?? '';

/** A button's opening tag, by the words it ends with. */
const buttonSaying = (html: string, text: string) =>
	new RegExp(`(<button[^>]*>)(?:<svg[^>]*>.*?</svg>)?\\s*${text}\\s*</button>`, 's').exec(
		html,
	)?.[1];

describe('the ways into a room', () => {
	it.each(LOCALES)(
		'offers going home again first, then "or" and the code with "Join", in %s',
		(locale) => {
			const t = translator(locale);
			const html = waysIn(locale);
			expect(buttonSaying(html, t('failure.retry'))).toMatch(/class="button primary wide/);
			expect(buttonSaying(html, t('room.join'))).toMatch(/class="button secondary/);
			const order = [t('failure.retry'), `>${t('room.or')}<`, t('room.code'), t('room.join')].map(
				(text) => html.indexOf(text),
			);
			expect(order.every((at) => at >= 0)).toBe(true);
			expect([...order].sort((a, b) => a - b)).toEqual(order);
			expect(html).toMatch(new RegExp(`<input[^>]*maxlength="${ROOM_CODE_LENGTH}"`));
		},
	);

	it.each(LOCALES)('says why the last stay ended, as it shows, in %s', (locale) => {
		expect(alertOf(waysIn(locale, { kind: 'failed', failure: 'room.removed' }))).toBe(
			translator(locale)('room.removed'),
		);
	});

	it('says home is on its way on its button, and nothing under them all', () => {
		const t = translator('en');
		const html = waysIn('en', { kind: 'finding', way: 'mine' });
		expect(buttonSaying(html, t('room.loading'))).toMatch(/class="button primary wide/);
		expect(html).toMatch(/<div class="ways[^"]*" aria-busy="true"/);
		expect(alertOf(html)).toBe('');
	});

	it.each(LOCALES)(
		'says a code that isn’t one under its field, and nothing more, in %s',
		(locale) => {
			const t = translator(locale);
			const html = waysIn(locale, { kind: 'failed', failure: 'room.badCode' });
			const said = t('room.badCode', { length: ROOM_CODE_LENGTH });
			const error = /<p id="([^"]+)" class="error[^"]*" role="alert">(.*?)<\/p>/.exec(html);
			expect(error?.[2]).toBe(said);
			expect(html).toMatch(new RegExp(`<input[^>]*aria-describedby="${error?.[1] ?? ''}"`));
			expect(html).toMatch(/<input[^>]*aria-invalid="true"/);
			expect(alertOf(html)).toBe('');
		},
	);

	it('says why home couldn’t come under them all', () => {
		const t = translator('en');
		const html = waysIn('en', { kind: 'failed', failure: 'room.serversFull' });
		expect(alertOf(html)).toBe(t('room.serversFull'));
		expect(html).not.toContain('aria-invalid="true"');
	});
});
