// The choice as rows drawn to HTML: a radio group, a radio button for each choice in one group,
// the one picked checked, in bold with its check, or none, each named, with its line under it and
// its language where it has them.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ChoiceRows from './ChoiceRows.svelte';
import { ICONS } from './icons';

const LEVELS = ['off', 'low', 'high'] as const;
type Level = (typeof LEVELS)[number];

const draw = (props: { current?: Level; detail?: boolean } = {}) =>
	render(ChoiceRows<Level>, {
		props: {
			choices: LEVELS,
			current: props.current,
			name: (level) => level.toUpperCase(),
			...(props.detail
				? { detail: (level: Level) => (level === 'high' ? 'More detail.' : undefined) }
				: {}),
			lang: (level) => (level === 'off' ? 'en' : undefined),
			label: 'Sound',
			onchange() {},
		},
	}).body.replace(/<!--.*?-->/g, '');

/** Each radio button's tag. */
const radios = (html: string) => html.match(/<input[^>]*>/g) ?? [];

/** How many checks the HTML draws. */
const checks = (html: string) => html.split(`d="${ICONS.check[0]}"`).length - 1;

describe('ChoiceRows', () => {
	it('is a radio group named for screen readers, a radio button for each choice', () => {
		const html = draw({ current: 'low' });
		expect(html).toMatch(/role="radiogroup"[^>]*aria-label="Sound"/);
		const all = radios(html);
		expect(all).toHaveLength(3);
		const names = all.map((tag) => /name="([^"]+)"/.exec(tag)?.[1]);
		expect(new Set(names).size).toBe(1);
		expect(all.every((tag) => tag.includes('type="radio"'))).toBe(true);
		// Each named by the label it sits in, its name and its line.
		expect(html.match(/<label[^>]*>\s*<input/g)).toHaveLength(3);
		for (const level of LEVELS) expect(html).toContain(level.toUpperCase());
	});

	it('checks the one picked, with its check, and none when it holds another', () => {
		const checked = (html: string) => radios(html).map((tag) => /\schecked[\s=>]/.test(tag));
		expect(checked(draw({ current: 'low' }))).toEqual([false, true, false]);
		expect(checks(draw({ current: 'low' }))).toBe(1);
		expect(draw({ current: 'low' }).indexOf('LOW')).toBeLessThan(
			draw({ current: 'low' }).indexOf(`d="${ICONS.check[0]}"`),
		);
		expect(checked(draw())).toEqual([false, false, false]);
		expect(checks(draw())).toBe(0);
	});

	it('draws a line under a choice where it has one', () => {
		const html = draw({ detail: true });
		expect(html.match(/class="detail[^"]*"/g)).toHaveLength(1);
		expect(html).toMatch(/HIGH<\/span>\s*<span class="detail[^"]*">More detail.<\/span>/);
		expect(draw()).not.toContain('class="detail');
	});

	it('says a choice’s language where it isn’t the screen’s', () => {
		const names = draw().match(/<span class="name[^"]*"[^>]*>/g) ?? [];
		expect(names.map((tag) => /lang="(\w+)"/.exec(tag)?.[1])).toEqual(['en', undefined, undefined]);
	});
});
