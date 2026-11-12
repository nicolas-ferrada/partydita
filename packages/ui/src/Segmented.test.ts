// The segmented choice drawn to HTML: a radio group, a radio button for each choice in one group,
// the one picked checked or none, each named, with its line under it and its language where it has
// them, and out of reach while it can't be picked from.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Segmented from './Segmented.svelte';

const PACES = ['quick', 'normal', 'long'] as const;
type Pace = (typeof PACES)[number];

const draw = (
	props: { current?: Pace; disabled?: boolean; detail?: boolean; spoken?: boolean } = {},
) =>
	render(Segmented<Pace>, {
		props: {
			choices: PACES,
			current: props.current,
			name: (pace) => pace.toUpperCase(),
			...(props.detail
				? { detail: (pace: Pace) => (pace === 'long' ? '~14 min' : undefined) }
				: {}),
			...(props.spoken ? { spoken: (pace: Pace) => `${pace} pace` } : {}),
			lang: (pace) => (pace === 'quick' ? 'en' : undefined),
			label: 'Pace',
			disabled: props.disabled ?? false,
			onchange() {},
		},
	}).body.replace(/<!--.*?-->/g, '');

/** Each radio button's tag. */
const radios = (html: string) => html.match(/<input[^>]*>/g) ?? [];

describe('Segmented', () => {
	it('is a radio group named for screen readers, a radio button for each choice', () => {
		const html = draw({ current: 'normal' });
		expect(html).toMatch(/role="radiogroup"[^>]*aria-label="Pace"/);
		const all = radios(html);
		expect(all).toHaveLength(3);
		const names = all.map((tag) => /name="([^"]+)"/.exec(tag)?.[1]);
		expect(new Set(names).size).toBe(1);
		expect(all.every((tag) => tag.includes('type="radio"'))).toBe(true);
		for (const pace of PACES) expect(html).toContain(pace.toUpperCase());
	});

	it('checks the one picked, and none when it holds another', () => {
		const checked = (html: string) => radios(html).map((tag) => /\schecked[\s=>]/.test(tag));
		expect(checked(draw({ current: 'normal' }))).toEqual([false, true, false]);
		expect(checked(draw())).toEqual([false, false, false]);
	});

	it('says a choice’s language where it isn’t the screen’s', () => {
		const labels = draw().match(/<label[^>]*>/g) ?? [];
		expect(labels.map((tag) => /lang="(\w+)"/.exec(tag)?.[1])).toEqual([
			'en',
			undefined,
			undefined,
		]);
	});

	it('draws a line under a choice where it has one', () => {
		const html = draw({ detail: true });
		expect(html.match(/<small[^>]*>[^<]*<\/small>/g)).toHaveLength(1);
		expect(html).toMatch(/LONG\s*<small[^>]*>~14 min<\/small>/);
		expect(draw()).not.toContain('<small');
	});

	it('names a choice in full for screen readers where it has a full name', () => {
		expect(
			radios(draw({ spoken: true })).map((tag) => /aria-label="([^"]*)"/.exec(tag)?.[1]),
		).toEqual(PACES.map((pace) => `${pace} pace`));
		expect(radios(draw()).some((tag) => tag.includes('aria-label'))).toBe(false);
	});

	it('is out of reach while it can’t be picked from', () => {
		expect(radios(draw({ disabled: true })).every((tag) => /\sdisabled[\s=>]/.test(tag))).toBe(
			true,
		);
		expect(radios(draw()).some((tag) => /\sdisabled[\s=>]/.test(tag))).toBe(false);
	});
});
