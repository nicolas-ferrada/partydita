// The LIVE chip drawn to HTML: the word it shows, which screen readers skip, and the full words they
// hear in its place, in every language the app ships, from its dictionaries.
import { LOCALES, translator } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import LiveChip from './LiveChip.svelte';

const draw = (text: string, label: string) =>
	render(LiveChip, { props: { text, label } }).body.replace(/<!--.*?-->/g, '');

describe('the LIVE chip', () => {
	it.each(LOCALES)('shows its word and says who is live in words, in %s', (locale) => {
		const t = translator(locale);
		const html = draw(t('live.chip'), t('live.memberLabel', { name: 'Luna' }));
		const shown = html.match(
			/<span class="word[^"]*" aria-hidden="true"[^>]*>([^<]*)<\/span>/,
		)?.[1];
		expect(shown).toBe(t('live.chip'));
		// Everything screen readers read: the chip without what's hidden from them.
		const heard = html
			.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
			.replace(/<[^>]+>/g, '')
			.trim();
		expect(heard).toBe(t('live.memberLabel', { name: 'Luna' }));
	});
});
