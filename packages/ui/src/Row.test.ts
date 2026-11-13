// A group's rows drawn to HTML: a row that does something as one button, named by its title, with
// its value and its chevron; one that leads to a page as a link; one with a switch, named by its
// title, whose words turn it too, or open what it opens; one with an action at its end; its own
// mark; danger's words; and a group named for screen readers where no heading names it.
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

/** The row's words and what goes with them, from their element's opening tag to its closing one. */
function textOf(html: string): string {
	const at = html.search(/<span class="text[\s"]/);
	let depth = 0;
	for (const tag of html.slice(at).matchAll(/<(\/?)span\b[^>]*>/g)) {
		depth += tag[1] ? -1 : 1;
		if (depth === 0) return html.slice(at, at + tag.index + tag[0].length);
	}
	return '';
}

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

	it('is named by all its words, as they show, a text beside it saying more', () => {
		const html = draw({
			title: 'Language',
			value: 'English',
			id: 'language',
			describedby: 'hint',
			onclick() {},
		});
		const button = tagOf(html, /<button[^>]*>/);
		expect(button).toContain('id="language"');
		expect(button).not.toContain('aria-labelledby');
		expect(button).not.toContain('aria-label=');
		expect(button).toContain('aria-describedby="hint"');
	});

	it('is one link to a new tab where it leads to a page, named by its words', () => {
		const html = draw({ title: 'Join the community', icon: 'message', opens: true, href: '/x' });
		expect(html).not.toContain('<button');
		const link = tagOf(html, /<a[^>]*>/);
		expect(link).toContain('href="/x"');
		expect(link).toContain('target="_blank"');
		expect(link).toContain('rel="noopener"');
		expect(link).not.toContain('aria-labelledby');
		expect(html).toMatch(/>Join the community<\/span>/);
		expect(chevron(html)).toBe(true);
	});

	it('opens from its words and turns by its switch alone, where it has both', () => {
		const html = draw({
			title: 'Streamer mode',
			icon: 'camera',
			opens: true,
			on: false,
			id: 'streamer',
			describedby: 'line',
			onclick() {},
		});
		const all = html.match(/<button[^>]*>/g) ?? [];
		expect(all).toHaveLength(2);
		const [words, toggle] = all;
		expect(words).toContain('id="streamer"');
		expect(words).not.toContain('role=');
		expect(toggle).toMatch(/role="switch"[^>]*aria-checked="false"/);
		// The words name their button, and the switch by the title, the text beside it saying more
		// about both.
		const title = /aria-labelledby="([^"]+)"/.exec(toggle ?? '')?.[1];
		expect(html).toMatch(new RegExp(`id="${title}"[^>]*>Streamer mode<`));
		expect(html.indexOf(`id="${title}"`)).toBeLessThan(html.indexOf('role="switch"'));
		expect(words).toContain('aria-describedby="line"');
		expect(toggle).toContain('aria-describedby="line"');
		// No label to turn the switch from the words, which open, the chevron right after them.
		expect(html).not.toContain('<label');
		expect(html.indexOf(`d="${ICONS.chevron[0]}"`)).toBeLessThan(html.indexOf('role="switch"'));
	});

	it('draws its own mark before the title where it has no chrome icon', () => {
		const mark = createRawSnippet(() => ({ render: () => '<span class="dot"></span>' }));
		const html = draw({ title: 'Impostor', on: true, mark });
		expect(html.indexOf('class="dot"')).toBeLessThan(html.indexOf('>Impostor<'));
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

	it('keeps its value, or its action, with its words, to go under them where both don’t fit', () => {
		const valued = draw({
			title: 'Graphics',
			icon: 'cube',
			value: 'Off: the 2D plaza',
			opens: true,
			onclick() {},
		});
		const words = textOf(valued);
		expect(hasClass(tagOf(words, /<span[^>]*>/), 'trailing')).toBe(true);
		expect(words).toMatch(/>Graphics<[\s\S]*>Off: the 2D plaza</);
		// The chevron stays at the row's end, beside them both.
		expect(chevron(words)).toBe(false);
		expect(chevron(valued)).toBe(true);
		const end = createRawSnippet(() => ({ render: () => '<button type="button">Unlink</button>' }));
		expect(textOf(draw({ title: 'Discord', detail: 'Linked', end }))).toMatch(
			/>Linked<[\s\S]*>Unlink</,
		);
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
