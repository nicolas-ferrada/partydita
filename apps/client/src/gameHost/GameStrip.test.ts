// The host's strip of games drawn to HTML: its squares on a tray, the pick's larger, under its name
// for screen readers, and nothing at its ends until it's laid out, where what goes there comes.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import GameStrip from './GameStrip.svelte';

const ITEMS = ['first', 'second', 'third'] as const;

const tile = createRawSnippet((item: () => string, picked: () => boolean) => ({
	render: () => `<button type="button" data-picked="${picked()}">${item()}</button>`,
}));

const ends = createRawSnippet(() => ({ render: () => '<span class="ends-here"></span>' }));

function draw(): string {
	return render(GameStrip<string>, {
		props: { items: ITEMS, picked: (item) => item === 'second', label: 'Change game', tile, ends },
	}).body.replace(/<!--.*?-->/gs, '');
}

describe('the host’s strip', () => {
	it('lists every square on its tray, the pick’s larger, under its name for screen readers', () => {
		const html = draw();
		expect(html).toMatch(
			/^<div class="tray[^"]*">\s*<ul class="strip[^"]*" aria-label="Change game"/,
		);
		expect(html.match(/<li/g)).toHaveLength(ITEMS.length);
		expect(html).toMatch(/<li class="picked[^"]*"><button type="button" data-picked="true">second/);
		expect(html.match(/data-picked="false"/g)).toHaveLength(2);
	});

	it('draws nothing at its ends before it’s laid out, as the table’s shape never has', () => {
		expect(draw()).not.toContain('ends-here');
	});
});
