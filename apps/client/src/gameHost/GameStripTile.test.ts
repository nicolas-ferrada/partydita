// A game in the host's strip over its lobby, drawn to HTML from a fake game's registry line: its
// scene alone on screen, and to a screen reader its name, the room's pick and why a locked game is
// locked, in English and Spanish.
import { translator, type Locale } from '@partydita/core';
import { PALETTE } from '@partydita/game-kit/palette';
import type { I18n } from '@partydita/ui';
import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import GameStripTile from './GameStripTile.svelte';
import type { ListedGame } from './registry';

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

const SCENE =
	'<rect x="10" y="10" width="30" height="30" fill="#fff"/><text x="60" y="60">B</text>';

/** A fake game, as the registry lists it: all the tile learns of it. */
const GAME: ListedGame = {
	id: 'tutti_frutti',
	entry: {
		name: { en: 'Fruit salad', es: '[es] Fruit salad' },
		card: { ...fakeCard('Pick a fruit, fast'), color: 'orange', scene: SCENE },
		load: () => new Promise(() => {}),
		available: true,
	},
};

type Props = ComponentProps<typeof GameStripTile>;

function draw(props: Partial<Props> = {}, locale: Locale = 'en'): string {
	return render(GameStripTile, {
		props: { i18n: i18nIn(locale), game: GAME, onpick() {}, ...props },
	}).body.replace(/<!--.*?-->/gs, '');
}

/** What a screen reader hears of `html`: its words, without what's hidden from it. */
const heard = (html: string): string =>
	html
		.replace(/<(svg|span)[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('a game in the host’s strip', () => {
	it('is a button with its card’s scene over its color, hidden from screen readers, and no line', () => {
		const html = draw();
		expect(html).toMatch(/^<button type="button" class="tile[^"]*"/);
		expect(html).not.toMatch(/<button[^>]*disabled/);
		expect(html).toMatch(/<span class="art[^"]*" aria-hidden="true"/);
		expect(html).toContain(SCENE);
		expect(html).toContain(PALETTE.orange);
		expect(heard(html)).toBe('Fruit salad');
		expect(html).not.toContain('Pick a fruit, fast');
	});

	it('rings the room’s pick, and says so', () => {
		const html = draw({ picked: true });
		expect(html).toMatch(/class="tile[^"]*\bpicked\b/);
		expect(html).toMatch(/<span class="ring[^"]*" aria-hidden="true">/);
		expect(heard(html)).toBe('Fruit salad Picked');
		expect(draw()).not.toContain('class="ring');
	});

	it('greys a locked game, says why, and can’t be pressed', () => {
		const html = draw({ locked: 'Coming soon' });
		expect(html).toMatch(/class="tile[^"]*\blocked\b/);
		expect(html).toMatch(/<button[^>]*disabled/);
		expect(heard(html)).toBe('Fruit salad Coming soon');
	});

	it('waits, dimmed, while the room opens again', () => {
		expect(draw({ disabled: true })).toMatch(/<button[^>]*disabled/);
	});

	it('speaks the language on screen', () => {
		const es = translator('es');
		expect(es('table.picked')).not.toBe(translator('en')('table.picked'));
		expect(heard(draw({ picked: true }, 'es'))).toBe(`[es] Fruit salad ${es('table.picked')}`);
	});
});
