// A beat drawn to HTML: what it holds grows to `to` times its size at the beat's middle. One that
// stays within its place leaves free on each side what it grows, and over and under it what it grows
// its height, whether it beats or not, so that at its peak it fills its place and never goes past
// it. Its height, and how it moves, only a browser lays out: they're measured there.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Pop from './Pop.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>Double points!</p>' }));

/** The beat's style, drawn with `props`. */
function styleOf(props: { to?: number; within?: boolean; inline?: boolean }): string {
	const html = render(Pop, { props: { trigger: 1, children, ...props } }).body;
	return /<div class="pop[^"]*"[^>]*style="([^"]*)"/.exec(html)?.[1] ?? '';
}

/** What it holds, as wide as at the beat's peak, as a share of its place's width. */
function peakOf(style: string): number {
	const to = Number(/--to: ([\d.]+)/.exec(style)?.[1]);
	const room = Number(/margin-inline: ([\d.]+)%/.exec(style)?.[1] ?? 0);
	return (1 - (2 * room) / 100) * to;
}

describe('Pop', () => {
	it('within its place, leaves free on each side what its beat grows, so that its peak fills the place', () => {
		for (const to of [undefined, 1.1, 1.12, 1.15, 1.25]) {
			const peak = peakOf(styleOf({ within: true, ...(to === undefined ? {} : { to }) }));
			expect(peak, String(to)).toBeLessThanOrEqual(1);
			expect(peak, String(to)).toBeGreaterThan(0.999);
		}
	});

	it('within its place, keeps room over and under it too, none until a browser lays it out', () => {
		expect(styleOf({ within: true })).toContain('margin-block: 0px');
	});

	it('leaves no room otherwise, as a beat narrower than its place or in a line of text', () => {
		for (const props of [{}, { to: 1.25 }, { inline: true }]) {
			expect(styleOf(props)).not.toContain('margin');
		}
	});
});
