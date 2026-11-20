// A game's button that waits, drawn to HTML: dimmed and said to be unavailable, yet a button the
// keyboard and a gamepad still reach, where a disabled one is out of their reach. HTML drawn on a
// server has no presses, so what one does is measured in a browser.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import GameButton from './GameButton.svelte';

const children = createRawSnippet(() => ({ render: () => '<span>Next</span>' }));

/** The button's opening tag, drawn with `props`. */
function opening(props: {
	waiting?: boolean;
	disabled?: boolean;
	look?: 'primary' | 'secondary' | 'link' | 'danger';
	paired?: boolean;
	place?: string;
}): string {
	const html = render(GameButton, { props: { onclick() {}, children, ...props } }).body;
	return html.slice(html.indexOf('<button'), html.indexOf('>', html.indexOf('<button')) + 1);
}

/** Whether `tag` has `name` among its classes. */
const hasClass = (tag: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(tag);

describe('GameButton', () => {
	it('waits dimmed and says it can’t be pressed, still a button the focus reaches', () => {
		for (const tag of [opening({ waiting: true }), opening({ waiting: true, look: 'link' })]) {
			expect(tag).toContain('aria-disabled="true"');
			expect(tag).not.toMatch(/\sdisabled[\s=>]/);
			expect(tag).not.toContain('tabindex');
			expect(hasClass(tag, 'dimmed')).toBe(true);
		}
	});

	it('is dimmed and out of reach while disabled, as before', () => {
		const tag = opening({ disabled: true });
		expect(tag).toMatch(/\sdisabled[\s=>]/);
		expect(hasClass(tag, 'dimmed')).toBe(true);
	});

	it('is marked by its place, for the focus that comes back to it, only where it has one', () => {
		expect(opening({ paired: true, place: 'hit' })).toContain('data-place="hit"');
		expect(opening({ paired: true })).not.toContain('data-place');
	});

	it('says nothing of waiting while it doesn’t', () => {
		const tag = opening({});
		expect(tag).not.toContain('aria-disabled');
		expect(tag).not.toMatch(/\sdisabled[\s=>]/);
		expect(hasClass(tag, 'dimmed')).toBe(false);
	});
});
