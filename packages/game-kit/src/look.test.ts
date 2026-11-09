// game-kit's pieces for the typing games, drawn to HTML: the header's lead and its title drawn by
// the game, the timer urgent from the seconds a phase says, the yellow panel, the yellow and the
// outlined buttons, and the frame's foot.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Frame from './Frame.svelte';
import GameButton from './GameButton.svelte';
import Header from './Header.svelte';
import { ICONS } from './icons';
import Panel from './Panel.svelte';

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

describe('Panel', () => {
	const children = snippet('<p>STOP!</p>');

	it('rings a highlight in yellow where it says, and in pink otherwise', () => {
		const yellow = draw(Panel, { highlight: true, yellow: true, children });
		expect(hasClass(yellow, 'highlight')).toBe(true);
		expect(hasClass(yellow, 'yellow')).toBe(true);
		expect(hasClass(draw(Panel, { highlight: true, children }), 'yellow')).toBe(false);
	});
});

describe('GameButton', () => {
	const children = snippet('<span>STOP!</span>');
	const onclick = () => {};

	it('fills the main action in yellow where it says, as a button still', () => {
		const html = draw(GameButton, { onclick, children, yellow: true });
		expect(html).toMatch(/^<button type="button"/);
		expect(hasClass(html, 'filled')).toBe(true);
		expect(hasClass(html, 'yellow')).toBe(true);
	});

	it('draws a lesser action in an outline, with its icon before its words', () => {
		const html = draw(GameButton, { onclick, children, outlined: true, icon: ICONS.lightbulb });
		expect(html).toMatch(/^<button type="button"/);
		expect(hasClass(html, 'outlined')).toBe(true);
		expect(hasClass(html, 'filled')).toBe(false);
		expect(html.indexOf('<svg')).toBeGreaterThan(-1);
		expect(html.indexOf('<svg')).toBeLessThan(html.indexOf('STOP!'));
		expect(html).toContain('width="18"');
	});

	it('draws no icon where it has none, and stays pink and filled by default', () => {
		const html = draw(GameButton, { onclick, children });
		expect(html).not.toContain('<svg');
		expect(hasClass(html, 'filled')).toBe(true);
		expect(hasClass(html, 'yellow')).toBe(false);
		expect(hasClass(html, 'outlined')).toBe(false);
	});
});

describe('Frame', () => {
	const frame = (extra: Record<string, unknown> = {}) =>
		draw(Frame as Component<Record<string, unknown>>, {
			kit,
			live: true,
			enter: 'writing:1',
			header: snippet('<h2>Write!</h2>'),
			children: snippet('<p class="phase">fields</p>'),
			...extra,
		});

	it('keeps the foot under the body, out of what scrolls', () => {
		const html = frame({ foot: snippet('<div class="bar">STOP!</div>') });
		const body = html.indexOf('class="body');
		const foot = html.indexOf('class="foot');
		expect(body).toBeGreaterThan(-1);
		expect(foot).toBeGreaterThan(html.indexOf('class="phase"'));
		// The body closes before the foot opens: the foot is the body's sibling, not inside it.
		const between = html.slice(body, foot);
		const opened = (between.match(/<div/g) ?? []).length;
		const closed = (between.match(/<\/div>/g) ?? []).length;
		expect(closed).toBe(opened);
		expect(html.indexOf('class="bar"')).toBeGreaterThan(foot);
	});

	it('draws no foot where the game has none', () => {
		expect(hasClass(frame(), 'foot')).toBe(false);
	});
});
