// game-kit's text field drawn to HTML: its label, hint, helper and error, its icons, its longest
// length, the keyboard's settings as the game asks for them, and none it doesn't.
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ICONS } from './icons';
import TextField from './TextField.svelte';

/** The field drawn to HTML with `props`, without Svelte's markers. */
const draw = (props: Record<string, unknown>): string =>
	render(TextField as Component<Record<string, unknown>>, {
		props: { max: 40, ...props },
	}).body.replace(/<!--.*?-->/gs, '');

/** The field's input element, as drawn. */
const inputOf = (html: string): string => /<input[^>]*>/.exec(html)?.[0] ?? '';

/** Whether `html` has an element with `name` among its classes. */
const hasClass = (html: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(html);

describe('TextField', () => {
	it('holds no more than the longest length it is given', () => {
		expect(inputOf(draw({ max: 32 }))).toContain('maxlength="32"');
	});

	it('names the input by its label, over the box, with its hint as the input’s', () => {
		const html = draw({ label: 'Fruit', hint: 'M…' });
		expect(html).toMatch(
			/<label[^>]*>\s*<span class="label[^"]*">Fruit<\/span>\s*<span class="box[^"]*">[\s\S]*<input/,
		);
		expect(inputOf(html)).toContain('placeholder="M…"');
	});

	it('takes the game’s own id, for a label of the game’s', () => {
		const html = draw({ id: 'clue', hint: 'Up to three words' });
		expect(inputOf(html)).toContain('id="clue"');
		expect(hasClass(html, 'label')).toBe(false);
	});

	it('says its helper under it, which the input points to', () => {
		const html = draw({ id: 'f', helper: 'real or fictional' });
		expect(html).toContain('<p id="f-said" class="said');
		expect(html).toContain('real or fictional');
		expect(inputOf(html)).toContain('aria-describedby="f-said"');
		expect(inputOf(html)).not.toContain('aria-invalid');
	});

	it('says what’s wrong in the helper’s place, and marks the input as wrong', () => {
		const html = draw({ id: 'f', helper: 'real or fictional', error: 'Doesn’t start with M' });
		expect(html).toContain('Doesn’t start with M');
		expect(html).not.toContain('real or fictional');
		expect(inputOf(html)).toContain('aria-invalid="true"');
		expect(inputOf(html)).toContain('aria-describedby="f-said"');
		expect(hasClass(html, 'wrong')).toBe(true);
	});

	it('draws an icon before it and a mark after it, both out of screen readers’ way', () => {
		const html = draw({ lead: ICONS.star, mark: ICONS.checkCircle });
		const icons = [...html.matchAll(/<svg[^>]*>\s*<path d="([^"]*)"/g)].map(([, d]) => d);
		expect(icons).toEqual([ICONS.star.d, ICONS.checkCircle.d]);
		expect(html.match(/aria-hidden="true"/g)).toHaveLength(2);
		expect(hasClass(html, 'mark')).toBe(true);
		expect(hasClass(inputOf(html), 'leading')).toBe(true);
		expect(hasClass(inputOf(html), 'marked')).toBe(true);
	});

	it('can’t be typed in while disabled', () => {
		const html = draw({ disabled: true });
		expect(inputOf(html)).toMatch(/\sdisabled(\s|=|\/?>)/);
		expect(hasClass(html, 'disabled')).toBe(true);
	});

	it('sets the keyboard as the game asks', () => {
		const input = inputOf(
			draw({ autocorrect: false, spellcheck: false, capitalize: 'sentences', enterkey: 'next' }),
		);
		expect(input).toContain('autocorrect="off"');
		expect(input).toContain('spellcheck="false"');
		expect(input).toContain('autocapitalize="sentences"');
		expect(input).toContain('enterkeyhint="next"');
		expect(input).toContain('autocomplete="off"');
	});

	it('leaves the keyboard to the browser where the game says nothing', () => {
		const input = inputOf(draw({}));
		expect(input).not.toMatch(/autocorrect|spellcheck|autocapitalize|enterkeyhint/);
	});
});
