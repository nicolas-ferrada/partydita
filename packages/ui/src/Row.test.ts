// A group's rows drawn to HTML: a row that does something as one button, with its value and its
// chevron; one with a switch, named by its title, whose words turn it too; one with an action at
// its end; danger's words; and a group named for screen readers where no heading names it.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ICONS } from './icons';
import Row from './Row.svelte';
import Rows from './Rows.svelte';

type Props = Parameters<typeof Row>[1];

const draw = (props: Props) => render(Row, { props }).body.replace(/<!--.*?-->/g, '');

const hasClass = (tag: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(tag);

/** The first tag that `pattern` finds. */
const tagOf = (html: string, pattern: RegExp) => html.match(pattern)?.[0] ?? '';

const chevron = (html: string) => ICONS.chevron.every((d) => html.includes(`d="${d}"`));

describe('Row', () => {
	it('is one button where it does something, its value in it, and a chevron where it opens', () => {
		const html = draw({
			title: 'Language',
			icon: 'globe',
			value: 'English',
			opens: true,
			haspopup: 'dialog',
			onclick() {},
		});
		expect(html.match(/<button/g)).toHaveLength(1);
		const button = tagOf(html, /<button[^>]*>/);
		expect(button).toContain('aria-haspopup="dialog"');
		expect(html.indexOf('Language')).toBeLessThan(html.indexOf('English'));
		expect(html.indexOf('English')).toBeGreaterThan(html.indexOf('<button'));
		expect(html.indexOf('English')).toBeLessThan(html.indexOf('</button>'));
		expect(chevron(html)).toBe(true);
		expect(chevron(draw({ title: 'Log out', onclick() {} }))).toBe(false);
	});

	it('is out of reach while its button can’t be pressed', () => {
		const html = draw({ title: 'Log out', onclick() {}, disabled: true });
		expect(tagOf(html, /<button[^>]*>/)).toMatch(/\sdisabled[\s=>]/);
	});

	it('names its switch by its title, says more by its line, and its words turn it too', () => {
		const html = draw({ title: 'Hide the plaza', detail: 'Games play the same.', on: true });
		const button = tagOf(html, /<button[^>]*>/);
		expect(button).toMatch(/role="switch"[^>]*aria-checked="true"/);
		const id = /\sid="([^"]+)"/.exec(button)?.[1];
		const title = /aria-labelledby="([^"]+)"/.exec(button)?.[1];
		const line = /aria-describedby="([^"]+)"/.exec(button)?.[1];
		expect(html).toMatch(new RegExp(`<label[^>]*for="${id}"`));
		expect(html).toMatch(new RegExp(`id="${title}"[^>]*>Hide the plaza<`));
		expect(html).toMatch(new RegExp(`id="${line}"[^>]*>Games play the same.<`));
		expect(tagOf(draw({ title: 'Hide the plaza', on: false }), /<button[^>]*>/)).toContain(
			'aria-checked="false"',
		);
	});

	it('fades its words and its switch while it can’t be turned, and says when it’s busy', () => {
		const html = draw({ title: 'Streamer mode', on: false, disabled: true, busy: true });
		expect(hasClass(tagOf(html, /<label[^>]*>/), 'faded')).toBe(true);
		const button = tagOf(html, /<button[^>]*>/);
		expect(button).toMatch(/\sdisabled[\s=>]/);
		expect(button).toContain('aria-busy="true"');
	});

	it('draws an action at its end, the row itself no button', () => {
		const end = createRawSnippet(() => ({ render: () => '<button type="button">Unlink</button>' }));
		const html = draw({ title: 'Discord', detail: 'Linked', end });
		expect(html.match(/<button/g)).toHaveLength(1);
		expect(html.indexOf('Linked')).toBeLessThan(html.indexOf('Unlink'));
	});

	it('is in danger’s words only for what can’t be undone', () => {
		const opening = (html: string) => tagOf(html, /<button[^>]*>/);
		expect(hasClass(opening(draw({ title: 'Delete', danger: true, onclick() {} })), 'danger')).toBe(
			true,
		);
		expect(hasClass(opening(draw({ title: 'Log out', onclick() {} })), 'danger')).toBe(false);
	});

	it('says its title’s language where it isn’t the screen’s', () => {
		expect(draw({ title: 'English', lang: 'en' })).toMatch(/lang="en"[^>]*>English</);
	});
});

describe('Rows', () => {
	it('is a group named for screen readers only where it has a name', () => {
		const children = createRawSnippet(() => ({ render: () => '<div>row</div>' }));
		const named = render(Rows, { props: { label: 'Sound', children } }).body;
		expect(named).toMatch(/role="group"[^>]*aria-label="Sound"/);
		const plain = render(Rows, { props: { children } }).body;
		expect(plain).not.toContain('role=');
		expect(plain).not.toContain('aria-label');
	});
});
