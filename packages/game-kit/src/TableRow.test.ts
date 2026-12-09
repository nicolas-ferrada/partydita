// The table's row drawn to HTML, as one piece for a phone and a computer: a list with an item for
// each one seated, in the view's order, each said as one item and drawn with its face, name, value
// and mark, the player's own outlined; who did it in the order they did it, for a phone's faces; the
// count in its words and what the game puts at its end; and nothing for a phone where it has nothing
// to show. Which of it a layout shows takes a browser's: the tests check it's all there to lay out.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import { chipWords, tableOf, type TableChip } from './table';
import TableRow from './TableRow.svelte';

const kit = translator('en');

const seat = (id: string, name: string, extra: Partial<GameSeat> = {}): GameSeat => ({
	id,
	name,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot: false,
	away: false,
	...extra,
});

const SEATS = [
	seat('p-ana', 'Ana'),
	seat('p-beto', 'Beto'),
	seat('p-caro', 'Caro', { away: true }),
];
const seatOf = (id: string): GameSeat | undefined => SEATS.find((one) => one.id === id);
const table = tableOf(
	{
		players: ['p-ana', 'p-beto', 'p-caro', '@publico'],
		done: ['p-caro', 'p-ana'],
		points: { 'p-ana': 1820, 'p-beto': 1630, 'p-caro': 1210 },
	},
	{ seatOf, you: 'p-beto' },
);

const draw = (props: Record<string, unknown>): string =>
	render(TableRow as Component<Record<string, unknown>>, { props: { kit, ...props } }).body.replace(
		/<!--.*?-->/gs,
		'',
	);

/** Each item: its classes, but Svelte's, its order among who did it, and what it says. */
const items = (html: string): { classes: string[]; at: string | null; said: string }[] =>
	[
		...html.matchAll(
			/<li class="([^"]*)"(?: style="--done-at: (\d+);")?>\s*<span class="said[^"]*">([^<]*)<\/span>/g,
		),
	].map(([, classes = '', at, said = '']) => ({
		classes: classes.split(/\s+/).filter((name) => name !== '' && !name.startsWith('svelte-')),
		at: at ?? null,
		said,
	}));

const words = (chip: TableChip | undefined): string => (chip ? chipWords(kit, chip) : '');

describe('TableRow', () => {
	it('lists a chip for each one seated, in the view’s order, each said as one item', () => {
		const html = draw({ chips: table.chips, words: '2/3 answered' });
		expect(html).toMatch(/^<div class="table[^"]*"><ul class="chips/);
		expect(items(html).map(({ said }) => said)).toEqual(table.chips.map(words));
	});

	it('marks who did it with a check, in the order they did it, and outlines the player’s own', () => {
		const html = draw({ chips: table.chips, words: '2/3 answered' });
		expect(items(html)).toEqual([
			{ classes: ['chip', 'done'], at: '1', said: words(table.chips[0]) },
			{ classes: ['chip', 'you'], at: null, said: words(table.chips[1]) },
			{ classes: ['chip', 'done', 'away'], at: '0', said: words(table.chips[2]) },
		]);
		expect(html.match(/<span class="check/g)).toHaveLength(2);
	});

	it('draws each one’s name and points, as the language writes a number, hidden from a screen reader', () => {
		const html = draw({ chips: table.chips });
		expect(html).toMatch(/<span class="drawn[^"]*" aria-hidden="true">/);
		expect(html).toMatch(/<span class="name[^"]*">Ana<\/span>/);
		expect(html).toMatch(/<span class="value[^"]*">1,820<\/span>/);
	});

	it('rings whose turn it is', () => {
		const turn = tableOf(
			{ players: ['p-ana', 'p-beto'], turn: 'p-ana' },
			{ seatOf, you: 'p-beto' },
		);
		expect(items(draw({ chips: turn.chips }))[0]?.classes).toEqual(['chip', 'turn']);
	});

	it('ends with what the game puts there, then the count in its words', () => {
		const end = createRawSnippet(() => ({ render: () => '<button>Add a bot</button>' }));
		const html = draw({ chips: table.chips, words: '2/3 answered', end });
		expect(html).toMatch(
			/<\/ul>\s*<div class="end[^"]*"><button>Add a bot<\/button><\/div>\s*<span class="words[^"]*">2\/3 answered<\/span><\/div>$/,
		);
	});

	it('puts after a chip what the game lets be done with it, and nothing where the game has none', () => {
		const action = createRawSnippet((chip: () => TableChip) => ({
			render: () => `<button>Remove ${chip().seat.name}</button>`,
		}));
		const html = draw({ chips: table.chips, action });
		for (const { seat } of table.chips) {
			expect(html).toMatch(
				new RegExp(
					`<span class="said[^"]*">${seat.name}[^<]*</span>\\s*<span class="drawn[\\s\\S]*?</span>\\s*<span class="act[^"]*"><button>Remove ${seat.name}</button></span>\\s*</li>`,
				),
			);
		}
		expect(draw({ chips: table.chips })).not.toMatch(/class="act/);
	});

	it('has nothing for a phone to show with no words and nobody done, and something otherwise', () => {
		const none = tableOf({ players: ['p-ana', 'p-beto'] }, { seatOf, you: 'p-beto' });
		expect(draw({ chips: none.chips })).toMatch(/^<div class="table quiet/);
		expect(draw({ chips: none.chips, words: '0/2 answered' })).not.toMatch(/quiet/);
		expect(draw({ chips: table.chips })).not.toMatch(/quiet/);
	});
});
