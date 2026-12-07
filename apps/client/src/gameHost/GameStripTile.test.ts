// A game in the host's strip over its lobby, drawn to HTML from a fake game's registry line: its
// scene and its name on screen, with a star on the recommended one, and to a screen reader its
// name, that it's recommended, the room's pick and why a locked game is locked, in English and
// Spanish.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { GAME_IDS } from '@partydita/protocol';
import { PALETTE } from '@partydita/game-kit/palette';
import { STAR } from '@partydita/game-kit/starIcon';
import type { I18n } from '@partydita/ui';
import { readFileSync } from 'node:fs';
import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import GameStripTile from './GameStripTile.svelte';
import type { ListedGame } from './registry';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

const SCENE =
	'<rect x="10" y="10" width="30" height="30" fill="#fff"/><text x="60" y="60">B</text>';

/** A fake game, as the registry lists it: all the tile learns of it. */
const GAME: ListedGame = {
	id: 'tutti_frutti',
	entry: {
		name: { en: 'Fruit salad', es: '[es] Fruit salad', pt: '[pt] Fruit salad' },
		card: { ...fakeCard('Pick a fruit, fast'), color: 'orange', scene: SCENE },
		load: () => new Promise(() => {}),
		available: true,
	},
};

/** The same game, marked as the one the table recommends to start with. */
const RECOMMENDED: ListedGame = { ...GAME, entry: { ...GAME.entry, recommended: true } };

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
	it('is a button with its card’s scene over its color, hidden from screen readers, and no line of its card', () => {
		const html = draw();
		expect(html).toMatch(/^<button type="button" class="tile[^"]*"/);
		expect(html).not.toMatch(/<button[^>]*disabled/);
		expect(html).toMatch(/<span class="art[^"]*" aria-hidden="true"/);
		expect(html).toContain(SCENE);
		expect(html).toContain(PALETTE.orange);
		expect(heard(html)).toBe('Fruit salad');
		expect(html).not.toContain('Pick a fruit, fast');
	});

	it('shows its name under its square, in the language on screen, the rest of its words unseen', () => {
		for (const locale of ['en', 'es'] as const) {
			const html = draw({ game: RECOMMENDED, picked: true }, locale);
			const shown = /<span class="name[^"]*">([^<]*)<\/span>/.exec(html)?.[1];
			expect(shown, locale).toBe(GAME.entry.name[locale]);
			expect(html.indexOf('class="name'), locale).toBeGreaterThan(html.indexOf('class="square'));
			expect(html.match(/class="words/g), locale).toHaveLength(2);
		}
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

	it('stars the game the table recommends to start with, and says so with its name', () => {
		const html = draw({ game: RECOMMENDED });
		expect(html).toMatch(/<span class="star[^"]*"><svg[^>]*aria-hidden="true"/);
		expect(html).toContain(STAR.d);
		expect(heard(html)).toBe('Fruit salad Recommended');
		expect(heard(draw({ game: RECOMMENDED, picked: true }))).toBe('Fruit salad Recommended Picked');
		expect(draw()).not.toContain('class="star');
		expect(heard(draw())).not.toContain('Recommended');
	});

	it('recommends no locked game, since it can’t be picked', () => {
		const html = draw({ game: RECOMMENDED, locked: 'Coming soon' });
		expect(html).not.toContain('class="star');
		expect(heard(html)).toBe('Fruit salad Coming soon');
	});

	it('waits, dimmed, while the room opens again', () => {
		expect(draw({ disabled: true })).toMatch(/<button[^>]*disabled/);
	});

	it('speaks the language on screen', () => {
		const en = translator('en');
		const es = translator('es');
		for (const key of ['table.picked', 'lobby.recommended'] as const) {
			expect(es(key), key).not.toBe(en(key));
		}
		expect(heard(draw({ picked: true }, 'es'))).toBe(`[es] Fruit salad ${es('table.picked')}`);
		expect(heard(draw({ game: RECOMMENDED }, 'es'))).toBe(
			`[es] Fruit salad ${es('lobby.recommended')}`,
		);
	});
});

describe('the table’s choice', () => {
	it('names no game in its code: a tile, how its game starts, whether the room locks it and which one the table recommends are the game’s registry line and card', () => {
		const dir = new URL('.', import.meta.url);
		for (const file of [
			'GameChoice.svelte',
			'GameStrip.svelte',
			'GameStripTile.svelte',
			'TableShape.svelte',
			'choice.ts',
		]) {
			const source = readFileSync(new URL(file, dir), 'utf8');
			for (const id of GAME_IDS)
				expect(source, `${file}: ${id}`).not.toMatch(new RegExp(`['"\`]${id}['"\`]`));
		}
	});
});
