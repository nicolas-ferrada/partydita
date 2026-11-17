// The host's strip of games drawn to HTML: its squares on a tray, the pick's larger, and an arrow
// at each end, which shows once the strip finds more that way, out of the Tab order and hidden from
// screen readers, since the squares take the focus and scroll into sight themselves.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import GameStrip from './GameStrip.svelte';

const ITEMS = ['first', 'second', 'third'] as const;

const tile = createRawSnippet((item: () => string, picked: () => boolean) => ({
	render: () => `<button type="button" data-picked="${picked()}">${item()}</button>`,
}));

function draw(): string {
	return render(GameStrip<string>, {
		props: { items: ITEMS, picked: (item) => item === 'second', label: 'Change game', tile },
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

	it('has an arrow at each end, a pointer’s, which shows only once the strip finds more that way', () => {
		const arrows = draw().match(/<button[^>]*class="arrow[^"]*"[^>]*>/g) ?? [];
		expect(arrows).toHaveLength(2);
		expect(arrows[0]).toMatch(/class="arrow before\b/);
		expect(arrows[1]).toMatch(/class="arrow after\b/);
		for (const arrow of arrows) {
			expect(arrow).toContain('tabindex="-1"');
			expect(arrow).toContain('aria-hidden="true"');
			expect(arrow).not.toMatch(/\bshown\b/);
		}
	});
});
