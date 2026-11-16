// A game's tile at the table's choice, drawn to HTML from a fake game's registry line: its scene,
// its name and line, a locked game and the recommended one as they read on screen and to a screen
// reader, the host's to press and everyone else's to read, a mode as a wide banner, in English and
// Spanish. The choice's code names no game: whatever the registry lists draws the same way, the
// host's strip too, and how a game starts, whether the room locks it and whether the table
// recommends it are its registry line's to say.
/// <reference types="node" />
import { GAME_IDS } from '@partydita/protocol';
import { translator, type Locale } from '@partydita/core';
import { PALETTE } from '@partydita/game-kit/palette';
import { STAR } from '@partydita/game-kit/starIcon';
import type { I18n } from '@partydita/ui';
import { readFileSync } from 'node:fs';
import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import GameTile from './GameTile.svelte';
import type { ListedGame } from './registry';

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

const SCENE =
	'<rect x="10" y="10" width="30" height="30" fill="#fff"/><text x="60" y="60">B</text>';

/** A fake game, as the registry lists it, with the marks its line gives: all the tile learns of it. */
const game = (marks: { mode?: true; recommended?: true } = {}): ListedGame => ({
	id: 'tutti_frutti',
	entry: {
		name: { en: 'Fruit salad', es: '[es] Fruit salad' },
		card: { ...fakeCard('Pick a fruit, fast'), color: 'orange', scene: SCENE },
		load: () => new Promise(() => {}),
		available: true,
		...marks,
	},
});

const RECOMMENDED = game({ recommended: true });

type Props = ComponentProps<typeof GameTile>;

function draw(props: Partial<Props> = {}, locale: Locale = 'en'): string {
	return render(GameTile, { props: { i18n: i18nIn(locale), game: game(), ...props } }).body.replace(
		/<!--.*?-->/gs,
		'',
	);
}

/** What a screen reader hears of `html`: its words, without what's hidden from it. */
const heard = (html: string): string =>
	html
		.replace(/<(svg|span)[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

const pick = () => {};

describe('a game’s tile', () => {
	it('draws its card’s scene over its color, hidden from screen readers', () => {
		const html = draw({ onpick: pick });
		expect(html).toMatch(/<span class="art[^"]*" aria-hidden="true"/);
		expect(html).toContain(SCENE);
		expect(html).toContain(PALETTE.orange);
		expect(heard(html)).not.toContain('B');
	});

	it('is a button for the host, which says the game’s name and its line', () => {
		const html = draw({ onpick: pick });
		expect(html).toMatch(/^<button type="button" class="tile[^"]*"/);
		expect(html).not.toMatch(/<button[^>]*disabled/);
		expect(heard(html)).toBe('Fruit salad Pick a fruit, fast');
	});

	it('says the same with nothing to press for everyone else', () => {
		const html = draw();
		expect(html).not.toContain('<button');
		expect(heard(html)).toBe('Fruit salad Pick a fruit, fast');
	});

	it('waits, dimmed, while the room opens again', () => {
		expect(draw({ onpick: pick, disabled: true })).toMatch(/<button[^>]*disabled/);
	});

	it('greys a locked game, tapes it “Locked”, says why in place of its line, and can’t be pressed', () => {
		const html = draw({ onpick: pick, locked: 'Coming soon' });
		expect(html).toMatch(/class="tile[^"]*\blocked\b/);
		expect(html).toMatch(/<button[^>]*disabled/);
		expect(heard(html)).toBe('Fruit salad Coming soon Locked');
		expect(html).not.toContain('Pick a fruit, fast');
		expect(heard(draw({ locked: 'Coming soon' }))).toBe('Fruit salad Coming soon Locked');
	});

	it('says “Recommended” with a star on the game the table recommends to start with, and on no other', () => {
		const html = draw({ game: RECOMMENDED, onpick: pick });
		expect(html).toMatch(/<span class="recommended[^"]*"><svg[^>]*aria-hidden="true"/);
		expect(html).toContain(STAR.d);
		expect(heard(html)).toBe('Fruit salad Pick a fruit, fast Recommended');
		expect(heard(draw({ game: RECOMMENDED }))).toBe('Fruit salad Pick a fruit, fast Recommended');
		expect(heard(draw({ game: game({ mode: true, recommended: true }), onpick: pick }))).toBe(
			'Fruit salad Pick a fruit, fast Recommended',
		);
		for (const other of [game(), game({ mode: true })]) {
			const plain = draw({ game: other, onpick: pick });
			expect(plain).not.toContain('class="recommended');
			expect(heard(plain)).toBe('Fruit salad Pick a fruit, fast');
		}
	});

	it('recommends no locked game, since it can’t be picked', () => {
		const html = draw({ game: RECOMMENDED, onpick: pick, locked: 'Coming soon' });
		expect(html).not.toContain('class="recommended');
		expect(heard(html)).toBe('Fruit salad Coming soon Locked');
		expect(heard(draw({ game: RECOMMENDED, locked: 'Coming soon' }))).toBe(
			'Fruit salad Coming soon Locked',
		);
	});

	it('draws a mode as a wide banner, its scene at its end', () => {
		const html = draw({ game: game({ mode: true }), onpick: pick });
		expect(html).toMatch(/class="tile[^"]*\bbanner\b/);
		expect(html).toContain('preserveAspectRatio="xMaxYMid meet"');
		expect(draw({ onpick: pick })).toContain('preserveAspectRatio="xMidYMid slice"');
	});

	it('says what it’s given in place of its card’s line, as how many games the night played', () => {
		const html = draw({ onpick: pick, line: '5 games played' });
		expect(heard(html)).toBe('Fruit salad 5 games played');
		expect(html).not.toContain('Pick a fruit, fast');
		expect(heard(draw({ line: 'Luna can open it' }))).toBe('Fruit salad Luna can open it');
		expect(heard(draw({ onpick: pick, line: '5 games played', locked: 'Opens soon' }))).toBe(
			'Fruit salad Opens soon Locked',
		);
	});

	it('speaks the language on screen, its labels the Spanish locale’s own', () => {
		const en = translator('en');
		const es = translator('es');
		// Each label reads otherwise in Spanish, so that a tile that says one in English fails here.
		for (const key of ['table.locked', 'table.soon', 'table.recommended'] as const) {
			expect(es(key), key).not.toBe(en(key));
		}
		expect(heard(draw({ onpick: pick }, 'es'))).toBe('[es] Fruit salad [es] Pick a fruit, fast');
		expect(heard(draw({ onpick: pick, locked: es('table.soon') }, 'es'))).toBe(
			`[es] Fruit salad ${es('table.soon')} ${es('table.locked')}`,
		);
		expect(heard(draw({ game: RECOMMENDED, onpick: pick }, 'es'))).toBe(
			`[es] Fruit salad [es] Pick a fruit, fast ${es('table.recommended')}`,
		);
	});
});

describe('the table’s choice', () => {
	it('names no game in its code: a tile, how its game starts and whether the room locks it are the game’s registry line and card', () => {
		const dir = new URL('.', import.meta.url);
		for (const file of [
			'GameChoice.svelte',
			'GameTile.svelte',
			'GameStripTile.svelte',
			'choice.ts',
		]) {
			const source = readFileSync(new URL(file, dir), 'utf8');
			for (const id of GAME_IDS)
				expect(source, `${file}: ${id}`).not.toMatch(new RegExp(`['"\`]${id}['"\`]`));
		}
	});
});
