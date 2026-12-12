// The notice drawn to HTML: its icon, its words and the line under them, and at most one action,
// which screen readers hear with the words; nothing in it takes the focus as it shows.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ICONS } from './icons';
import Notice from './Notice.svelte';

type Props = Partial<Parameters<typeof Notice>[1]>;

const draw = (props: Props = {}) =>
	render(Notice, {
		props: { icon: 'reload', title: 'A new version is ready', ...props },
	}).body.replace(/<!--.*?-->/g, '');

const buttons = (html: string) => [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)];

describe('Notice', () => {
	it('shows its icon, which screen readers skip, and its words', () => {
		const html = draw();
		expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
		for (const d of ICONS.reload) expect(html).toContain(`d="${d}"`);
		expect(html).toMatch(/<p class="title[^"]*">A new version is ready<\/p>/);
		expect(html).not.toContain('class="line');
	});

	it('says more in a quieter line under its words, where it has one', () => {
		const html = draw({ line: 'Reload to get it.' });
		expect(html.indexOf('Reload to get it.')).toBeGreaterThan(html.indexOf('</p>'));
		expect(html).toMatch(/<p class="line[^"]*">Reload to get it\.<\/p>/);
	});

	it('marks a line that counts down as a timer, which screen readers don’t hear each time it changes', () => {
		expect(draw({ line: 'In 7 s', counting: true })).toMatch(
			/<p class="line[^"]*" role="timer">In 7 s<\/p>/,
		);
		expect(draw({ line: 'Reload to get it.' })).not.toContain('role="timer"');
	});

	it('has no action unless it has one, and then one, which its words describe', () => {
		expect(buttons(draw())).toEqual([]);
		const html = draw({ action: { label: 'Reload', onPress() {} } });
		const all = buttons(html);
		expect(all).toHaveLength(1);
		expect(all[0]?.[2]).toContain('Reload');
		const described = /aria-describedby="([^"]+)"/.exec(all[0]?.[1] ?? '')?.[1];
		expect(html).toMatch(new RegExp(`<div class="words[^"]*" id="${described ?? '-'}">`));
	});

	it('takes on what else its holder gives it, as a status of its own', () => {
		expect(draw({ role: 'status' })).toMatch(/^<div role="status" class="notice[^"]*">/);
		expect(draw({ 'aria-hidden': 'true' })).toMatch(/^<div aria-hidden="true" class="notice/);
	});

	it('never takes the focus as it shows', () => {
		const html = draw({ action: { label: 'Reload', onPress() {} } });
		expect(html).not.toContain('autofocus');
		expect(html).not.toContain('tabindex');
	});
});
