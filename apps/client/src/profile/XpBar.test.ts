// The XP bar and the level line, drawn to HTML: the bar as full as the server's numbers say, drawn
// where it ends whether or not it fills from where it was, empty where the level needs nothing, and
// its line under it, or the one its screen gives; the level line in yellow.
import { translator, type Locale } from '@partydita/core';
import { PALETTE } from '@partydita/game-kit/palette';
import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import LevelLine from './LevelLine.svelte';
import { fillTransform, xpLine } from './xp';
import XpBar from './XpBar.svelte';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });

const SEVEN = { level: 7, into: 15, needed: 60 };

function draw(props: Partial<ComponentProps<typeof XpBar>> = {}, locale: Locale = 'en'): string {
	return render(XpBar, {
		props: { i18n: i18nIn(locale), level: SEVEN, ...props },
	}).body.replace(/<!--.*?-->/gs, '');
}

/** The fill's transform as drawn. */
const fillOf = (html: string): string | undefined =>
	/class="fill[^"]*"[^>]*style="transform: ([^;"]+);?"/.exec(html)?.[1];

/** The words under the bar. */
const lineOf = (html: string): string | undefined =>
	/<p class="line[^"]*"[^>]*>([^<]*)<\/p>/.exec(html)?.[1];

describe('the XP bar', () => {
	it('is as full as the server’s numbers say, and says them and what’s left', () => {
		const html = draw();
		expect(fillOf(html)).toBe(fillTransform(0.25));
		expect(lineOf(html)).toBe('15/60 XP · 45 XP to level 8');
		expect(html).toContain(PALETTE.yellow);
	});

	it('says its line in Spanish from its own texts', () => {
		expect(lineOf(draw({}, 'es'))).toBe(xpLine(i18nIn('es'), SEVEN));
	});

	it('is drawn where it ends, whether or not it fills from where it was', () => {
		expect(fillOf(draw({ was: 3 }))).toBe(fillTransform(0.25));
		expect(fillOf(draw({ was: 0 }))).toBe(fillTransform(0.25));
	});

	it('is empty where the level needs nothing', () => {
		expect(fillOf(draw({ level: { level: 7, into: 15, needed: 0 } }))).toBe(fillTransform(0));
	});

	it('keeps the bar from screen readers, which read its line', () => {
		expect(draw()).toMatch(/<div class="bar[^"]*"[^>]*aria-hidden="true"/);
	});

	it('shows the line its screen gives instead', () => {
		expect(lineOf(draw({ line: '15/60 XP · 12 games · 3 won' }))).toBe(
			'15/60 XP · 12 games · 3 won',
		);
	});

	it('is thinner where its screen asks', () => {
		expect(draw({ slim: true })).toMatch(/<div class="bar slim/);
		expect(draw()).not.toMatch(/<div class="bar slim/);
	});
});

describe('the level line', () => {
	it('says the level and its rank, in yellow', () => {
		const html = render(LevelLine, { props: { i18n: i18nIn('en'), level: 7 } }).body;
		expect(html).toMatch(/<p class="level[^"]*"[^>]*>Level 7 · Silver<\/p>/);
		expect(html).toContain(PALETTE.yellow);
	});
});
