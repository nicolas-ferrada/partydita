// 21's cards drawn to HTML, as the production client draws them: every card face up, its rank and
// its suit's shape in red or ink, and the back; a row of them, side by side or overlapping, with
// one label for screen readers; and the deck, three backs that screen readers skip.
import { TWENTY_ONE_RANKS, TWENTY_ONE_SUITS, type TwentyOneCard } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { cardHeight, CARD_WIDTHS } from '../row';
import { SUIT_SHAPES } from '../suits';
import CardRow from './CardRow.svelte';
import Deck from './Deck.svelte';
import PlayingCard from './PlayingCard.svelte';

/** `html` without the markers Svelte leaves for hydration, nor the classes it scopes styles by. */
const bare = (html: string): string =>
	html.replace(/<!--.*?-->/gs, '').replace(/ svelte-[a-z0-9]+/g, '');

const card = (props: { card: TwentyOneCard | null; width: number }): string =>
	bare(render(PlayingCard, { props }).body);

const row = (props: Parameters<typeof CardRow>[1]): string => bare(render(CardRow, { props }).body);

/** How many times `part` shows in `html`. */
const count = (html: string, part: string): number => html.split(part).length - 1;

describe('a card face up', () => {
	it('draws every rank and suit, at every size the game uses', () => {
		for (const width of Object.values(CARD_WIDTHS)) {
			for (const rank of TWENTY_ONE_RANKS) {
				for (const suit of TWENTY_ONE_SUITS) {
					const html = card({ card: `${rank}${suit}`, width });
					expect(html, `${rank}${suit}`).toContain(`<span class="rank">${rank}</span>`);
					expect(html, `${rank}${suit}`).toContain(`d="${SUIT_SHAPES[suit]}"`);
					expect(html).toContain(`--w: ${width}px;`);
					expect(html).toContain(`--h: ${cardHeight(width)}px;`);
				}
			}
		}
	});

	it('paints hearts and diamonds red, and spades and clubs in ink', () => {
		for (const [one, color] of [
			['10H', 'red'],
			['QD', 'red'],
			['AS', 'ink'],
			['7C', 'ink'],
		] as const) {
			expect(card({ card: one, width: 60 }), one).toMatch(
				new RegExp(`^<div class="card face ${color}[\\s"]`),
			);
		}
	});

	it('draws its suit as a shape, which a screen reader skips, with nothing to load', () => {
		const html = card({ card: 'KH', width: 30 });
		expect(html).toContain('<svg class="suit" viewBox="0 0 1 1" aria-hidden="true"');
		expect(html).not.toMatch(/href|url\(|<img|<use/);
	});
});

describe('a card face down', () => {
	it('draws its back, with its frame inside, and nothing of its face', () => {
		for (const width of Object.values(CARD_WIDTHS)) {
			const html = card({ card: null, width });
			expect(html).toMatch(/^<div class="card back[\s"]/);
			expect(html).toContain('<span class="frame"></span>');
			expect(html).not.toContain('rank');
			expect(html).not.toContain('<svg');
		}
	});
});

describe('a row of cards', () => {
	it('is one image to a screen reader, named by its label, its cards hidden from it', () => {
		const html = row({ cards: ['5S', '6H'], width: 60, label: '5 of spades, 6 of hearts: 11' });
		expect(html).toMatch(/^<div class="row" role="img" aria-label="5 of spades, 6 of hearts: 11"/);
		expect(count(html, 'aria-hidden="true"')).toBeGreaterThanOrEqual(2);
	});

	it('lays its cards side by side, those face up first, then those face down', () => {
		const html = row({ cards: ['9S'], hidden: 2, width: 60, label: '' });
		expect(html).toContain('--row-width: 192px; --row-height: 84px;');
		const lefts = [...html.matchAll(/class="at"[^>]*style="--left: ([\d.]+)px;/g)].map(([, left]) =>
			Number(left),
		);
		expect(lefts).toEqual([0, 66, 132]);
		expect(count(html, 'class="card face')).toBe(1);
		expect(count(html, 'class="card back')).toBe(2);
		expect(html.indexOf('card face')).toBeLessThan(html.indexOf('card back'));
	});

	it('overlaps them where it says', () => {
		const html = row({ cards: ['KD'], hidden: 3, width: 30, overlap: true, label: '' });
		expect(html).toContain('--row-width: 79.5px; --row-height: 42px;');
		const lefts = [...html.matchAll(/class="at"[^>]*style="--left: ([\d.]+)px;/g)].map(([, left]) =>
			Number(left),
		);
		expect(lefts).toEqual([0, 16.5, 33, 49.5]);
	});

	it('draws every card in its place as it first shows', () => {
		const html = row({
			cards: ['KD', '5C'],
			width: 30,
			overlap: true,
			label: '',
			place: { seat: 0, seats: 4 },
		});
		expect(html).not.toMatch(/transform|opacity/);
	});
});

describe('the deck', () => {
	it('is three backs, each a little up and right of the one under it, which screen readers skip', () => {
		const html = bare(render(Deck, { props: {} }).body);
		expect(html).toMatch(/^<div class="deck" aria-hidden="true"/);
		expect(html).toContain('width: 40px; height: 53.6px;');
		expect(count(html, 'class="card back')).toBe(3);
		expect(count(html, '--w: 34px;')).toBe(3);
		const places = [...html.matchAll(/style="left: (\d+)px; top: (\d+)px;"/g)].map(
			([, left, top]) => [Number(left), Number(top)],
		);
		expect(places).toEqual([
			[0, 6],
			[3, 3],
			[6, 0],
		]);
	});
});
