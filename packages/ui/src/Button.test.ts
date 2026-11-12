// The button drawn to HTML: its four looks, today's props as the looks they stand for, its sizes,
// its icon, and while it can't be pressed or what it did is on its way. HTML drawn on a server has
// no presses, so what one does is measured in a browser.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Button from './Button.svelte';

const children = createRawSnippet(() => ({ render: () => '<span>Play</span>' }));

type Props = Omit<Parameters<typeof Button>[1], 'onclick' | 'children'>;

/** The button's opening tag, drawn with `props`. */
function opening(props: Props = {}): string {
	const html = render(Button, { props: { onclick() {}, children, ...props } }).body;
	return html.slice(html.indexOf('<button'), html.indexOf('>', html.indexOf('<button')) + 1);
}

/** Whether `tag` has `name` among its classes. */
const hasClass = (tag: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(tag);

const LOOKS = ['primary', 'secondary', 'link', 'danger'] as const;

/** The one look `tag` is drawn in. */
const lookOf = (tag: string) => LOOKS.filter((look) => hasClass(tag, look));

describe('Button', () => {
	it('is the primary without a look, and each look it’s given', () => {
		expect(lookOf(opening())).toEqual(['primary']);
		for (const variant of LOOKS) expect(lookOf(opening({ variant }))).toEqual([variant]);
	});

	it('draws today’s props as the looks they stand for, until the screens move', () => {
		expect(lookOf(opening({ quiet: true }))).toEqual(['secondary']);
		expect(lookOf(opening({ danger: true }))).toEqual(['danger']);
		expect(lookOf(opening({ quiet: true, danger: true }))).toEqual(['danger']);
		const big = opening({ big: true });
		expect(lookOf(big)).toEqual(['primary']);
		expect(hasClass(big, 'wide')).toBe(true);
	});

	it('is small or as wide as its place only when asked', () => {
		expect(hasClass(opening({ small: true }), 'small')).toBe(true);
		expect(hasClass(opening({ wide: true }), 'wide')).toBe(true);
		const plain = opening();
		expect(hasClass(plain, 'small')).toBe(false);
		expect(hasClass(plain, 'wide')).toBe(false);
	});

	it('draws a chrome icon before its words, which screen readers skip', () => {
		const html = render(Button, { props: { onclick() {}, children, icon: 'plus' } }).body;
		expect(html.indexOf('<svg')).toBeLessThan(html.indexOf('Play'));
		expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
		expect(render(Button, { props: { onclick() {}, children } }).body).not.toContain('<svg');
	});

	it('is out of reach while disabled', () => {
		expect(opening({ disabled: true })).toMatch(/\sdisabled[\s=>]/);
		expect(opening()).not.toMatch(/\sdisabled[\s=>]/);
	});

	it('says it’s busy while what it did is on its way, still a button the focus reaches', () => {
		const busy = opening({ busy: true });
		expect(busy).toContain('aria-busy="true"');
		expect(busy).not.toMatch(/\sdisabled[\s=>]/);
		expect(opening()).not.toContain('aria-busy');
	});

	it('passes on what screen readers hear of what it opens', () => {
		const tag = opening({
			describedby: 'why',
			expanded: true,
			controls: 'menu',
			haspopup: 'dialog',
		});
		expect(tag).toContain('aria-describedby="why"');
		expect(tag).toContain('aria-expanded="true"');
		expect(tag).toContain('aria-controls="menu"');
		expect(tag).toContain('aria-haspopup="dialog"');
	});
});
