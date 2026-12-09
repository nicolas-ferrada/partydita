// A question's reveal drawn to HTML, as the production client's, in English and Spanish: the options
// in the player's own order, the right one and the player's wrong one, who picked each, how the
// player did, everyone ranked from where they stood before it with what it gave each, what comes
// next, and the report's flag for those with a seat. Every number on it is the view's.
import type { GameSeat, GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	kit,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { optionOrder } from '../order';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** The reveal as `you` sees it, with whatever `change` makes of its view. */
const reveal = (
	{ you = BETO, change = {} }: { you?: string; change?: object } = {},
	texts: GameTranslate<typeof en> = t,
): string =>
	draw(snapshotOf('reveal', { you, view: { ...VIEWS.reveal, ...change }, seats: SEATS }), texts);

/**
 * Each tile as it reads, in its place's order: what a screen reader hears, its option's gradient,
 * and the ring out of its edge, by its tone, or '' where it has none.
 */
const tilesOf = (html: string): { label: string; option: string; ring: string }[] =>
	html
		.split(/(?=<div class="tile)/)
		.slice(1)
		.map((tile) => ({
			label: /^<div class="tile[^"]*" role="img" aria-label="([^"]*)">/.exec(tile)?.[1] ?? '',
			option:
				/<span class="fill[^"]*" style="--fill: var\(--ui-option-(\d)\);">/.exec(tile)?.[1] ?? '',
			ring: /<span class="ring (\w+)/.exec(tile)?.[1] ?? '',
		}));

/** How many faces each tile shows, and how many more it says there are, in its place's order. */
const pickersOf = (html: string): { faces: number; more: string }[] =>
	html
		.split(/<div class="tile/)
		.slice(1)
		.map((tile) => ({
			faces: tile.match(/<span class="picker/g)?.length ?? 0,
			more: /<span class="more[^"]*">([^<]*)<\/span>/.exec(tile)?.[1] ?? '',
		}));

/** How the player did, as it reads, or undefined where it doesn't show. */
const saidOf = (html: string): { text: string; kind: string } | undefined => {
	const said = /<p class="said (\w+)[^"]*" role="status">\s*([^<]*?)\s*<\/p>/.exec(html);
	return said ? { kind: said[1] ?? '', text: said[2] ?? '' } : undefined;
};

/** Each row of the ranking, as it reads: what screen readers skip, its tags and spaces gone. */
function rowsOf(html: string): string[] {
	const found = /<ol class="ranked[^"]*"[^>]*>([\s\S]*?)<\/ol>/.exec(html)?.[1];
	return [...(found ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => {
		let said = row ?? '';
		for (let before = ''; before !== said;) {
			before = said;
			said = said.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '');
		}
		return said
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();
	});
}

const FLAG = /<button[^>]*class="flag/;

describe('a question’s reveal', () => {
	it('shows the question’s words, and its options in the player’s own order', () => {
		const options = VIEWS.reveal.question.options;
		for (const you of [ANA, BETO, CARO]) {
			const html = reveal({ you });
			expect(html, you).toContain(`>${VIEWS.reveal.question.text}</p>`);
			const order = optionOrder(you, VIEWS.reveal.index, options.length);
			expect(
				tilesOf(html).map(({ label }) => label.split('. ')[0]),
				you,
			).toEqual(
				order.map((option, place) =>
					kit('kit.option', { letter: 'ABCD'[place] ?? '', text: options[option] ?? '' }),
				),
			);
		}
	});

	it('rings the right answer in success, the player’s wrong one in danger, each in its place’s gradient', () => {
		const looks = (you: string): Record<string, string> =>
			Object.fromEntries(
				tilesOf(reveal({ you })).map(({ label, ring }) => [
					label.replace(/^kit\.option \w /, ''),
					ring,
				]),
			);
		expect(looks(BETO)).toEqual({
			[`Canberra. ${kit('kit.rightAnswer')}`]: 'success',
			[`Sydney. ${kit('kit.yourAnswer')}`]: 'danger',
			Melbourne: '',
			Perth: '',
		});
		expect(tilesOf(reveal()).map(({ option }) => option)).toEqual(['1', '2', '3', '4']);
		// Ana got it right, and Zoe watched: neither has a wrong one.
		for (const you of [ANA, ZOE]) {
			expect(
				Object.values(looks(you)).filter((ring) => ring === 'danger'),
				you,
			).toEqual([]);
			expect(
				Object.values(looks(you)).filter((ring) => ring === 'success'),
				you,
			).toEqual(['success']);
		}
	});

	it('beats the right answer and shakes the player’s wrong one', () => {
		const html = reveal();
		expect(html).toMatch(
			/<div class="pop[^"]*" style="--to: 1.05;[^"]*">\s*<div class="tile[^"]*" role="img" aria-label="[^"]*Canberra/,
		);
		expect(html.match(/<div class="pop/g)).toHaveLength(1);
	});

	it('shows who picked each option, up to four faces and then how many more', () => {
		const ids = Array.from({ length: 12 }, (_, i) => `p-${i}`);
		const seats: readonly GameSeat[] = ids.map((id) => ({
			id,
			name: id,
			avatar: null,
			character: { body: 'pink', accessory: 'none', accent: 'pink' },
			bot: true,
			away: false,
		}));
		// Six right, three on Sydney, one on Perth, and two with no answer.
		const choices = Object.fromEntries(
			ids.map((id, i) => [id, i < 6 ? 1 : i < 9 ? 0 : i < 10 ? 2 : null]),
		);
		const view = {
			...VIEWS.reveal,
			players: ids,
			scores: Object.fromEntries(ids.map((id) => [id, 0])),
			result: { choices, points: {} },
		};
		const html = draw(snapshotOf('reveal', { you: 'p-0', view, seats }));
		const byOption = Object.fromEntries(
			optionOrder('p-0', view.index, 4).map((option, place) => [option, pickersOf(html)[place]]),
		);
		expect(byOption).toEqual({
			0: { faces: 3, more: '' },
			1: { faces: 4, more: kit('kit.andMore', { count: 2 }) },
			2: { faces: 1, more: '' },
			3: { faces: 0, more: '' },
		});
	});

	it('says the player was right with the points the server gave them, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(saidOf(reveal({ you: ANA }, texts)), language).toEqual({
				kind: 'right',
				text: texts('reveal.right', { points: 925 }),
			});
		}
		const doubled = { result: { ...VIEWS.reveal.result, points: { [ANA]: 1850 } } };
		expect(saidOf(reveal({ you: ANA, change: doubled }))?.text).toBe(
			t('reveal.right', { points: 1850 }),
		);
		expect(reveal({ you: ANA })).toMatch(
			/<div class="pop[^"]*" style="--to: 1.25;[^"]*">\s*<p class="said right/,
		);
	});

	it('says the player was wrong, or gave no answer, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(saidOf(reveal({ you: BETO }, texts)), language).toEqual({
				kind: 'wrong',
				text: texts('reveal.wrong'),
			});
			expect(saidOf(reveal({ you: CARO }, texts)), language).toEqual({
				kind: 'none',
				text: texts('reveal.none'),
			});
		}
		expect(saidOf(reveal({ you: BETO }, LANGUAGES.es))?.text).toBe('Incorrecto');
	});

	it('says nothing of how one who watches did', () => {
		expect(saidOf(reveal({ you: ZOE }))).toBeUndefined();
		expect(saidOf(draw(snapshotOf('reveal', { watching: true })))).toBeUndefined();
	});

	it('ranks everyone from where they stood before the question, with what it gave each, above nothing', () => {
		// Drawn as they stood before the question, from which the ranking slides as it shows.
		expect(rowsOf(reveal())).toEqual([
			`Ana ${kit('kit.gained', { points: 925 })} ${t('points', { count: 1785 })}`,
			`${kit('kit.you', { name: 'Beto' })} ${t('points', { count: 1630 })}`,
			`Caro ${t('points', { count: 880 })}`,
			`Dani ${t('points', { count: 0 })}`,
		]);
		const other = {
			scores: { [ANA]: 1000, [BETO]: 2500, [CARO]: 880, [DANI]: 0 },
			result: { ...VIEWS.reveal.result, points: { [ANA]: 0, [BETO]: 700 } },
		};
		expect(rowsOf(reveal({ change: other })).slice(0, 2)).toEqual([
			`Ana ${t('points', { count: 1000 })}`,
			`${kit('kit.you', { name: 'Beto' })} ${kit('kit.gained', { points: 700 })} ${t('points', { count: 1800 })}`,
		]);
		expect(reveal()).toContain('--ranked-row: 40px;');
		expect(reveal()).toContain('style="--ranked-one: 3;');
	});

	it('says what comes next: the next question, or the results after the last', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(reveal({}, texts), language).toContain(`>${texts('reveal.next')}</p>`);
			const last = reveal({ change: { index: 9 } }, texts);
			expect(last, language).toContain(`>${texts('reveal.last')}</p>`);
			expect(last, language).not.toContain(texts('reveal.next'));
		}
	});

	it('gives those with a seat the question’s flag, closed, and one who watches none', () => {
		const html = reveal();
		expect(html).toMatch(FLAG);
		expect(html).not.toContain('class="reasons');
		expect(html).not.toContain(t('report.thanks'));
		expect(reveal({ you: ZOE })).not.toMatch(FLAG);
		expect(draw(snapshotOf('reveal', { watching: true }))).not.toMatch(FLAG);
	});
});
