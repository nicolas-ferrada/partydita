// The round button drawn to HTML: its name for screen readers, its icon, over the plaza or not,
// and while it can't be pressed.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import IconButton from './IconButton.svelte';
import { ICONS } from './icons';

type Props = Omit<Parameters<typeof IconButton>[1], 'icon' | 'label' | 'onclick'>;

const draw = (props: Props = {}) =>
	render(IconButton, { props: { icon: 'close', label: 'Close', onclick() {}, ...props } }).body;

/** The button's opening tag. */
const opening = (html: string) =>
	html.slice(html.indexOf('<button'), html.indexOf('>', html.indexOf('<button')) + 1);

const hasClass = (tag: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(tag);

describe('IconButton', () => {
	it('is named for screen readers, and draws its icon, which they skip', () => {
		const html = draw();
		expect(opening(html)).toContain('aria-label="Close"');
		expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
		for (const d of ICONS.close) expect(html).toContain(`d="${d}"`);
	});

	it('is lifted only over the plaza', () => {
		expect(hasClass(opening(draw({ floating: true })), 'floating')).toBe(true);
		expect(hasClass(opening(draw()), 'floating')).toBe(false);
	});

	it('is out of reach while disabled', () => {
		expect(opening(draw({ disabled: true }))).toMatch(/\sdisabled[\s=>]/);
		expect(opening(draw())).not.toMatch(/\sdisabled[\s=>]/);
	});

	it('says what it opens', () => {
		const tag = opening(draw({ haspopup: 'dialog', expanded: false }));
		expect(tag).toContain('aria-haspopup="dialog"');
		expect(tag).toContain('aria-expanded="false"');
	});
});
