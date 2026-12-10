// The who's-done row drawn to HTML: its words with the count, then a face for each one who did it,
// in the view's order, and none for one the count leaves out.
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import DoneRow from './DoneRow.svelte';
import type { ReadyCount } from './ready';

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
	seat('p-beto', 'Beto', { away: true }),
	seat('@bot-caro', 'Caro', { bot: true }),
	seat('p-dani', 'Dani'),
];
const seatOf = (id: string): GameSeat | undefined => SEATS.find((one) => one.id === id);

const draw = (done: readonly string[]): string =>
	render(DoneRow as Component<Record<string, unknown>>, {
		props: {
			players: [...SEATS.map(({ id }) => id), '@publico'],
			done,
			seatOf,
			words: ({ ready, total }: ReadyCount) => `${ready}/${total} answered`,
		},
	}).body.replace(/<!--.*?-->/gs, '');

/** The faces drawn, by the initial each shows. */
const faces = (html: string): string[] =>
	[...html.matchAll(/<span class="face[^"]*"[^>]*>(.*?)<\/span>\s*<\/span>/gs)].map(
		([, face]) => /data-initial="([^"]*)"/.exec(face ?? '')?.[1] ?? '',
	);

describe('DoneRow', () => {
	it('says how many of how many did it, as who’s ready counts them', () => {
		// Beto is away and hasn't answered: the row doesn't wait on him.
		expect(draw(['@bot-caro', 'p-ana'])).toContain('2/3 answered');
	});

	it('shows a face for each one it counts, in the view’s order, the audience’s seat left out', () => {
		const html = draw(['@publico', '@bot-caro', 'p-ana']);
		expect(html).toContain('2/3 answered');
		expect(faces(html)).toEqual(['C', 'A']);
	});

	it('keeps one who answered and then stepped away, faint', () => {
		const html = draw(['p-beto']);
		expect(html).toContain('1/4 answered');
		expect(faces(html)).toEqual(['B']);
		expect(html).toMatch(/class="face[^"]*\baway\b/);
	});

	it('shows only its words while nobody has done it', () => {
		const html = draw([]);
		expect(html).toContain('0/3 answered');
		expect(faces(html)).toEqual([]);
	});
});
