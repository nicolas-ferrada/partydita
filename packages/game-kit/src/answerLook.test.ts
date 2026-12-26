// game-kit's pieces for the answer games, drawn to HTML: the header's aside drawn by the game, as a
// category's chip, a phase that comes in from the side, a phase that fills the frame's height, and a
// phase laid out wider than the column, its header and foot keeping the column's width.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { COLUMN_WIDTH, SIDE_WIDTH, WIDEST_COLUMN_WIDTH } from './column';
import Enter from './Enter.svelte';
import Frame from './Frame.svelte';
import Header from './Header.svelte';

const kit = translator('en');

/** A snippet that draws `html`, as a game's would. */
const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

/** `component` drawn to HTML with `props`, without Svelte's markers. */
const draw = (component: Component<Record<string, unknown>>, props: Record<string, unknown>) =>
	render(component, { props }).body.replace(/<!--.*?-->/gs, '');

/** The opening tag of the first element with `name` among its classes, or ''. */
const tagOf = (html: string, name: string): string =>
	new RegExp(`<[a-z0-9]+ class="(?:[^"]*\\s)?${name}[\\s"][^>]*>`).exec(html)?.[0] ?? '';

describe('Header', () => {
	const header = (extra: Record<string, unknown> = {}) =>
		draw(Header as Component<Record<string, unknown>>, {
			kit,
			title: 'Question 3/10',
			deadline: 8_000,
			clock: { now: () => 0 },
			...extra,
		});

	it('draws the aside the game draws at the end of the title’s row, as a category’s chip', () => {
		const html = header({ aside: snippet('<span class="chip">Science</span>') });
		const top =
			/<div class="top[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<div class="tools/.exec(html)?.[1] ?? '';
		expect(top.indexOf('<h2')).toBeGreaterThan(-1);
		expect(top.indexOf('class="chip"')).toBeGreaterThan(top.indexOf('</h2>'));
		expect(tagOf(html, 'drawn')).not.toBe('');
	});

	it('draws the aside as a chip where the game gives words, as the round, and nothing where it gives none', () => {
		const words = header({ aside: 'Round 2/5' });
		expect(words).toMatch(/<span class="round[^"]*">Round 2\/5<\/span>/);
		expect(tagOf(words, 'drawn')).toBe('');
		expect(header({ aside: '' })).not.toContain('class="round');
		expect(header()).not.toContain('class="round');
	});

	it('draws no title where the game gives none, its aside alone in the row', () => {
		const html = header({ title: null, aside: snippet('<span class="chip">Science</span>') });
		expect(html).not.toContain('<h2');
		expect(tagOf(html, 'top')).not.toBe('');
		expect(html).toContain('<span class="chip">Science</span>');
	});

	it('draws no title’s row where the game gives neither a title nor an aside, its tools first', () => {
		const html = header({ title: null, aside: '' });
		expect(html).not.toContain('<h2');
		expect(tagOf(html, 'top')).toBe('');
		expect(tagOf(html, 'tools')).not.toBe('');
	});

	it('keeps the title’s place where the game gives an empty one', () => {
		const html = header({ title: '' });
		expect(tagOf(html, 'top')).not.toBe('');
		expect(html).toMatch(/<h2 class="title[^"]*">\s*<\/h2>/);
	});
});

describe('Enter', () => {
	const enter = (extra: Record<string, unknown> = {}) =>
		draw(Enter as Component<Record<string, unknown>>, {
			children: snippet('<p>A</p>'),
			...extra,
		});

	it('comes in from below by a share of its height, as every phase does', () => {
		const tag = tagOf(enter(), 'enter');
		expect(tag).toContain('--from-x: 0%');
		expect(tag).toContain('--from-y: 4%');
	});

	it('comes in from the side where it says, by a share of its width', () => {
		const tag = tagOf(enter({ sideways: true, offset: 0.08, delay: 70 }), 'enter');
		expect(tag).toContain('--from-x: 8%');
		expect(tag).toContain('--from-y: 0%');
		expect(tag).toContain('--delay: 70ms');
	});

	it('takes its parent’s height where it says, as a filling phase', () => {
		expect(tagOf(enter({ fill: true }), 'enter')).toMatch(/class="enter fill /);
		expect(tagOf(enter(), 'enter')).not.toContain('fill');
	});
});

describe('Frame', () => {
	const frame = (extra: Record<string, unknown> = {}) =>
		draw(Frame as Component<Record<string, unknown>>, {
			kit,
			live: true,
			enter: 'choose:0',
			header: snippet('<h2>Dilemma 1/10</h2>'),
			children: snippet('<p class="phase">duel</p>'),
			...extra,
		});

	it('fills the body’s height with the phase where the game says, coming in as every phase', () => {
		const html = frame({ fill: true });
		expect(tagOf(html, 'body')).toMatch(/class="body fill /);
		expect(tagOf(html, 'enter')).toMatch(/class="enter fill /);
		expect(html.indexOf('class="phase"')).toBeGreaterThan(html.indexOf('class="enter'));
		const scrolls = frame();
		expect(tagOf(scrolls, 'body')).not.toContain('fill');
		expect(tagOf(scrolls, 'enter')).not.toContain('fill');
	});

	it('leaves a filling phase less room under it on a short place', () => {
		expect(tagOf(frame({ fill: true, short: true }), 'body')).toMatch(/class="body short fill /);
	});

	it('lays the phase out wider where the game says, its foot as wide as the column, and its header too but on a computer', () => {
		const column = `var(--kit-column, ${COLUMN_WIDTH}px)`;
		const widest = `min(var(--kit-room, 100%), ${WIDEST_COLUMN_WIDTH}px)`;
		const html = frame({ wide: true, foot: snippet('<div class="bar">Next</div>') });
		expect(tagOf(html, 'column')).toMatch(/class="column wide /);
		expect(tagOf(html, 'column')).not.toContain('max-width');
		expect(tagOf(html, 'foot')).toContain(`max-width: ${column}`);
		expect(tagOf(html, 'body')).toContain(`max-width: ${widest}`);
		// The header's two widths, which the page's layout picks between: the column's, or on a
		// computer the phase's.
		expect(tagOf(html, 'head')).toContain(`--narrow: ${column}`);
		expect(tagOf(html, 'head')).toContain(`--widest: ${widest}`);
	});

	it('keeps the phase in the column where the game doesn’t say, and beside a side foot', () => {
		const narrow = frame({ foot: snippet('<div class="bar">Next</div>') });
		expect(tagOf(narrow, 'column')).not.toContain('wide');
		expect(tagOf(narrow, 'column')).toContain(`max-width: var(--kit-column, ${COLUMN_WIDTH}px)`);
		for (const part of ['head', 'body', 'foot']) expect(tagOf(narrow, part)).not.toContain('style');
		const beside = frame({ wide: true, side: true, foot: snippet('<div class="keys">Q</div>') });
		expect(tagOf(beside, 'column')).not.toContain('wide');
		expect(tagOf(beside, 'column')).toContain(
			`max-width: min(var(--kit-room, 100%), ${COLUMN_WIDTH + SIDE_WIDTH}px)`,
		);
		expect(tagOf(beside, 'body')).not.toContain('style');
	});
});
