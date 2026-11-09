// game-kit's pieces for the answer games, drawn to HTML: the header's aside drawn by the game, as a
// category's chip, and a phase that comes in from the side.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Enter from './Enter.svelte';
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
		expect(tagOf(html, 'top')).toContain('middle');
	});

	it('keeps the aside in words where the game gives words, and nothing where it gives none', () => {
		const words = header({ aside: 'Round 2/5' });
		expect(words).toMatch(/<span class="aside[^"]*">Round 2\/5<\/span>/);
		expect(tagOf(words, 'drawn')).toBe('');
		expect(tagOf(words, 'top')).not.toContain('middle');
		expect(header({ aside: '' })).not.toContain('class="aside');
		expect(header()).not.toContain('class="aside');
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
});
