// game-kit's pieces for the typing games, drawn to HTML: the header's lead and its title drawn by
// the game, and the timer urgent from the seconds a phase says.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Header from './Header.svelte';

const kit = translator('en');

/** A snippet that draws `html`, as a game's would. */
const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

/** `component` drawn to HTML with `props`, without Svelte's markers. */
function draw<Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props,
): string {
	return render(component, { props }).body.replace(/<!--.*?-->/gs, '');
}

/** Whether `html` has an element with `name` among its classes. */
const hasClass = (html: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(html);

/** A server's clock stopped at 0, so that a deadline is that many milliseconds away. */
const clock = { now: () => 0 };

describe('Header', () => {
	const header = (extra: Record<string, unknown> = {}) =>
		draw(Header as Component<Record<string, unknown>>, {
			kit,
			title: 'Write!',
			deadline: 8_000,
			clock,
			...extra,
		});

	it('draws the lead before the title and the row under it, beside both', () => {
		const html = header({ lead: snippet('<span class="letter">M</span>') });
		expect(hasClass(html, 'lead')).toBe(true);
		expect(html.indexOf('class="letter"')).toBeLessThan(html.indexOf('<h2'));
		expect(hasClass(header(), 'lead')).toBe(false);
	});

	it('draws the title as the game draws it, where it draws its own', () => {
		const html = header({ title: snippet('<span class="chip">Your turn!</span>') });
		expect(html).toMatch(/<h2[^>]*>\s*<span class="chip">Your turn!<\/span>\s*<\/h2>/);
		expect(header()).toMatch(/<h2[^>]*>Write!<\/h2>/);
	});

	it('turns the timer urgent under the seconds the phase says, and under 5 otherwise', () => {
		expect(hasClass(header({ urgentUnder: 10 }), 'urgent')).toBe(true);
		expect(hasClass(header(), 'urgent')).toBe(false);
		expect(hasClass(header({ deadline: 4_000 }), 'urgent')).toBe(true);
	});
});
