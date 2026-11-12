// The dilemmas a game played, drawn to HTML as the production client lists them on its podium: each
// with its category's icon, named for screen readers, its number, and each option after its letter
// with how many picked it, as the view counted them.
import type { DilemmaPast } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { categoryIconOf, NEUTRAL_ICON } from '../icons';
import History from './History.svelte';

const PLAYED: readonly DilemmaPast[] = [
	{
		cat: 'food',
		catName: 'Food',
		options: ['Pizza forever', 'Tacos forever'],
		counts: [7, 0],
	},
	{
		cat: 'a_newer_category',
		catName: 'Space',
		options: ['Live on the Moon', 'Live on Mars'],
		counts: [3, 11],
	},
];

/** The list drawn, without the markers Svelte leaves for hydration. */
const draw = (history: readonly DilemmaPast[]): string =>
	render(History, { props: { history, letters: ['A', 'B'] } }).body.replace(/<!--.*?-->/g, '');

/** Each dilemma as it reads: its icon's path, its category's name and its words. */
function rowsOf(html: string): { icon: string; category: string; said: string }[] {
	return [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => ({
		icon: /<path d="([^"]*)"/.exec(row ?? '')?.[1] ?? '',
		category: /role="img"[^>]*aria-label="([^"]*)"/.exec(row ?? '')?.[1] ?? '',
		said: (row ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim(),
	}));
}

describe('the dilemmas played', () => {
	it('lists each in order, with its category’s icon and name, and how many picked each side', () => {
		expect(rowsOf(draw(PLAYED))).toEqual([
			{
				icon: categoryIconOf('food').d,
				category: 'Food',
				said: '1. A Pizza forever 7 B Tacos forever 0',
			},
			{
				icon: NEUTRAL_ICON.d,
				category: 'Space',
				said: '2. A Live on the Moon 3 B Live on Mars 11',
			},
		]);
	});

	it('writes each option’s letter on its option’s gradient, as its card had it', () => {
		const html = draw(PLAYED.slice(0, 1));
		expect(html).toMatch(
			/<span class="letter[^"]*" style="--fill: var\(--ui-option-1\);">A<\/span>/,
		);
		expect(html).toMatch(
			/<span class="letter[^"]*" style="--fill: var\(--ui-option-2\);">B<\/span>/,
		);
	});
});
