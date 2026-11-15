// The players' categories drawn to HTML, in English and Spanish, as the production client lays them
// out: what to write, the field and "Done", "Change" with the player's category once it's in, how
// many are done, and one who watches told they'll play from the next round.
import type { GameSnapshot } from '@partydita/game-kit';
import { TUTTI_FRUTTI_CATEGORY_NAME } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	BETO,
	contextOf,
	DANI,
	PRIVATE,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };

type Language = keyof typeof LANGUAGES;

/** The screen's HTML in `language`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: Language = 'en'): string =>
	render(Game, { props: { context: contextOf(room, LANGUAGES[language]) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** Beto's screen while the players write their categories. */
const writing = (extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf('category_write', extra);

/** The field's input element, as drawn. */
const inputOf = (html: string): string => /<input[^>]*>/.exec(html)?.[0] ?? '';

/** The text of the button at the field. */
const buttonOf = (html: string): string =>
	/<button type="button" class="button primary[^"]*"[^>]*>([^<]*)<\/button>/
		.exec(html)?.[1]
		?.trim() ?? '';

/** The classes of the table's row's place, which say whether a phone shows it. */
const rowOf = (html: string): string =>
	/<div class="(table(?: phone)?) svelte-[^"]*"><div class="table/.exec(html)?.[1] ?? '';

const LANGUAGE_KEYS = Object.keys(LANGUAGES) as Language[];

describe('CategoryWrite', () => {
	it('asks for a category, in a field as long as a category’s name may be, in each language', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const html = draw(writing(), language);
			expect(html, language).toContain(t('category.help'));
			const input = inputOf(html);
			expect(input, language).toContain(`maxlength="${TUTTI_FRUTTI_CATEGORY_NAME.max}"`);
			expect(input, language).toContain(`placeholder="${t('category.hint')}"`);
			expect(input, language).toContain('enterkeyhint="done"');
			// The help names the field.
			const id = /id="([^"]+)"/.exec(input)?.[1];
			expect(html, language).toContain(`<label class="help svelte-`);
			expect(html, language).toMatch(new RegExp(`<label[^>]*for="${id}"`));
			expect(buttonOf(html), language).toBe(t('category.send'));
		}
	});

	it('says how many are done out of the seated players who are in, in each language', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			expect(draw(writing(), language), language).toContain(
				t('category.progress', { done: 1, total: 4 }),
			);
		}
		const room = writing();
		const away = {
			...room,
			seats: SEATS.map((seat) => (seat.id === DANI ? { ...seat, away: true } : seat)),
		};
		expect(draw(away)).toContain(LANGUAGES.en('category.progress', { done: 1, total: 3 }));
	});

	it('turns "Done" into "Change" once the player’s category is in, and says it', () => {
		const view = { ...VIEWS.category_write, ready: [BETO] };
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const html = draw(writing({ view, own: PRIVATE.category('Things in a fridge') }), language);
			expect(buttonOf(html), language).toBe(t('category.change'));
			expect(html, language).toContain(t('category.yours', { name: 'Things in a fridge' }));
			expect(html, language).toContain(t('category.progress', { done: 1, total: 4 }));
		}
	});

	it('keeps "Done" until the room counts the player done', () => {
		const html = draw(writing({ own: PRIVATE.category('Things in a fridge') }));
		expect(buttonOf(html)).toBe(LANGUAGES.en('category.send'));
		expect(html).not.toContain(LANGUAGES.en('category.yours', { name: 'Things in a fridge' }));
	});

	it('holds "Done" back while the room opens again', () => {
		expect(draw(writing({ live: false }))).toMatch(
			/<button type="button" class="button primary[^"]*"[^>]*disabled/,
		);
		expect(draw(writing())).not.toMatch(
			/<button type="button" class="button primary[^"]*"[^>]*disabled/,
		);
	});

	it('tells one who watches they’ll play from the next round, with no field', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const html = draw(writing({ you: ZOE, own: PRIVATE.spectator(0) }), language);
			expect(html, language).toContain(t('category.help'));
			expect(html, language).toContain(t('watching'));
			expect(inputOf(html), language).toBe('');
			// How many are done only in the table's row that a computer shows over it all.
			expect(html, language).toContain(t('category.progress', { done: 1, total: 4 }));
			expect(rowOf(html), language).toBe('table');
		}
	});

	it('shows how many are done on a phone too, under the field of one who writes a category', () => {
		expect(rowOf(draw(writing()))).toBe('table phone');
	});
});
