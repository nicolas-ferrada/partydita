// Tutti Frutti on a stream page, drawn to HTML in English and Spanish as the streamer plays it, with
// no private view: before round 1, "Hidden on stream", full size, where their category would be
// written, over how many are done; in the writing and as it closes, each category's field with its
// name and hint, and "Hidden on stream", compact, where their answer would be, with no field to type
// in; who called STOP!, but nothing of how their answers went, which a stream page never sends.
// Nothing of their category or answers shows even where a private view came. Off a stream page,
// each draws as before.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	contextOf,
	INPUT_OPENS_AT,
	kit,
	PRIVATE,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** Beto's screen in `phase`, on a stream page or off it. */
const roomOf = (
	phase: 'category_write' | 'writing' | 'closing',
	onStream: boolean,
	extra: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot => ({ ...snapshotOf(phase, extra), onStream });

/** Each "Hidden on stream" drawn, by its size. */
const coversIn = (html: string): ('full' | 'compact')[] =>
	[...html.matchAll(/class="hidden( compact)? svelte-[\w-]+"/g)].map(([, compact]) =>
		compact ? 'compact' : 'full',
	);

/** The sheet's fields' names, in their order. */
const labelsOf = (html: string): string[] =>
	[
		...html.slice(html.indexOf('<ol class="sheet')).matchAll(/<span class="label[^"]*">([^<]*)</g),
	].map(([, name = '']) => name);

const NAMES = ['Animal', 'Color', 'Country', 'Famous person', 'A Simpsons character'];

/** Beto's category, and his answers, as his private view brings them. */
const CATEGORY = 'Things in a fridge';
const ANSWERS = { animal: 'Moose', color: 'Magenta' };

/** Every delivery line under the closing's banner, in `t`'s words. */
const deliveries = (t: GameTranslate<typeof en>): string[] => [
	t('closing.sending'),
	t('closing.sent'),
	t('closing.late'),
	t('closing.unsure'),
];

describe('Tutti Frutti on a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('covers the category being written, over how many are done, and nothing of it', () => {
			for (const own of [null, PRIVATE.category(CATEGORY)]) {
				const html = draw(roomOf('category_write', true, { own }), t);
				expect(coversIn(html)).toEqual(['full']);
				expect(html).toContain(t('category.help'));
				expect(html).toMatch(
					new RegExp(
						`${kit('kit.hiddenOnStream')}[\\s\\S]*?${t('category.progress', { done: 1, total: 4 })}`,
					),
				);
				expect(html).not.toContain('<input');
				expect(html).not.toContain(CATEGORY);
				expect(html).not.toMatch(new RegExp(`>\\s*${t('category.send')}\\s*</button>`));
				expect(html).not.toContain(t('category.yours', { name: CATEGORY }));
				expect(html).not.toContain(t('watching'));
			}
		});

		it('covers each answer in the writing, under its category’s name, and nothing of them', () => {
			for (const own of [null, PRIVATE.answers(2, ANSWERS)]) {
				const html = draw(roomOf('writing', true, { own }), t);
				expect(labelsOf(html)).toEqual(NAMES);
				expect(coversIn(html)).toEqual(NAMES.map(() => 'compact'));
				expect(html).toContain('real or fictional');
				expect(html).not.toContain('<input');
				for (const answer of Object.values(ANSWERS)) expect(html).not.toContain(answer);
				expect(html).not.toContain(t('watching'));
			}
		});

		it('names a player’s own category in sky, with a person before it, as their field does', () => {
			const html = draw(roomOf('writing', true), t);
			expect(html.split('class="field covered sky').length - 1).toBe(1);
			expect(html).toMatch(/class="field covered sky[^"]*"[\s\S]*?A Simpsons character/);
		});

		it('says who called STOP! as the writing closes, but not how the answers went', () => {
			for (const own of [null, PRIVATE.answers(2, ANSWERS)]) {
				const html = draw(roomOf('closing', true, { own }), t);
				expect(html).toContain(t('closing.bastaBy', { name: 'Beto' }));
				for (const said of deliveries(t)) expect(html).not.toContain(said);
				expect(coversIn(html)).toEqual(NAMES.map(() => 'compact'));
				for (const answer of Object.values(ANSWERS)) expect(html).not.toContain(answer);
			}
		});

		it('says the time is up once it ran out on the server’s clock, with the fields covered', () => {
			const view = { ...VIEWS.writing, writeEndsAt: INPUT_OPENS_AT + 10_000 };
			const html = draw(roomOf('writing', true, { view }), t);
			expect(html).toContain(t('closing.timeUp'));
			for (const said of deliveries(t)) expect(html).not.toContain(said);
			expect(coversIn(html)).toEqual(NAMES.map(() => 'compact'));
			const open = draw(roomOf('writing', true), t);
			expect(open).not.toContain(t('closing.timeUp'));
		});

		it('shows the round’s letter alone until typing opens, with nothing covered', () => {
			const view = { ...VIEWS.writing, inputOpensAt: INPUT_OPENS_AT + 30_000 };
			const html = draw(roomOf('writing', true, { view }), t);
			expect(html).toContain(t('writing.letterIs'));
			expect(coversIn(html)).toEqual([]);
		});

		it('tells a streamer who watches this round so, with nothing covered', () => {
			for (const phase of ['category_write', 'writing'] as const) {
				const html = draw(roomOf(phase, true, { you: ZOE, watching: true }), t);
				expect(html, phase).toContain(t('watching'));
				expect(coversIn(html), phase).toEqual([]);
			}
		});
	});
});

describe('Tutti Frutti off a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('gives the player their category’s field, as before', () => {
			const view = { ...VIEWS.category_write, ready: [ANA, BETO] };
			const left = snapshotOf('category_write', { view, own: PRIVATE.category(CATEGORY) });
			for (const room of [left, { ...left, onStream: false }]) {
				const html = draw(room, t);
				expect(html).toContain('<input');
				expect(html).toContain(t('category.yours', { name: CATEGORY }));
				expect(coversIn(html)).toEqual([]);
			}
		});

		it('gives the player a field for each category, and says how the answers went, as before', () => {
			for (const phase of ['writing', 'closing'] as const) {
				const html = draw(roomOf(phase, false, { own: PRIVATE.answers(2, ANSWERS) }), t);
				expect(labelsOf(html), phase).toEqual(NAMES);
				expect(html.split('<input').length - 1, phase).toBe(NAMES.length);
				expect(coversIn(html), phase).toEqual([]);
				expect(html, phase).not.toContain(kit('kit.hiddenOnStream'));
			}
			expect(draw(roomOf('closing', false), t)).toContain(t('closing.sending'));
		});
	});
});
