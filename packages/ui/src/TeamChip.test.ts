// The team's chip drawn to HTML: the word it shows, which screen readers skip, and the full words
// they hear in its place, in every language the app ships, from its dictionaries; the chip's team
// form, within the name's line.
import { LOCALES, translator } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TeamChip from './TeamChip.svelte';

const draw = (text: string, label: string) =>
	render(TeamChip, { props: { text, label } }).body.replace(/<!--.*?-->/g, '');

describe('the team’s chip', () => {
	it.each(LOCALES)('shows its word and says it’s the team in words, in %s', (locale) => {
		const t = translator(locale);
		const html = draw(t('team.chip'), t('team.label'));
		const shown = html.match(/<span[^>]*aria-hidden="true"[^>]*>([^<]*)<\/span>/)?.[1];
		expect(shown).toBe(t('team.chip'));
		// Everything screen readers read: the chip without what's hidden from them.
		const heard = html
			.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
			.replace(/<[^>]+>/g, '')
			.trim();
		expect(heard).toBe(t('team.label'));
	});

	it('is the chip’s team form, no taller than the line it sits in', () => {
		const chip = draw('DEV', 'Partydita team')
			.match(/^<span class="([^"]*)"/)?.[1]
			?.split(' ');
		expect(chip).toContain('team');
		expect(chip).toContain('inline');
		expect(chip).not.toContain('live');
	});
});
