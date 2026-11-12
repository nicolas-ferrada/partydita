// A member's level drawn to HTML: the short words it shows, which screen readers skip, and the full
// ones they hear in their place, in every language the app ships, from its dictionaries; a plain
// chip, within the name's line.
import { LOCALES, translator } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import LevelChip from './LevelChip.svelte';

const draw = (text: string, label: string) =>
	render(LevelChip, { props: { text, label } }).body.replace(/<!--.*?-->/g, '');

describe('the level chip', () => {
	it.each(LOCALES)('shows the level in short and says it in words, in %s', (locale) => {
		const t = translator(locale);
		const html = draw(t('member.level', { level: 7 }), t('member.levelLabel', { level: 7 }));
		const shown = html.match(/<span[^>]*aria-hidden="true"[^>]*>([^<]*)<\/span>/)?.[1];
		expect(shown).toBe(t('member.level', { level: 7 }));
		// Everything screen readers read: the chip without what's hidden from them.
		const heard = html
			.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
			.replace(/<[^>]+>/g, '')
			.trim();
		expect(heard).toBe(t('member.levelLabel', { level: 7 }));
	});

	it('is a plain chip, no taller than the line it sits in', () => {
		const chip =
			draw('Lv 7', 'Level 7')
				.match(/^<span class="([^"]*)"/)?.[1]
				?.split(' ') ?? [];
		expect(chip).toContain('inline');
		expect(chip).not.toContain('live');
	});
});
