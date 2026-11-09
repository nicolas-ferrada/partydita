// The filter chip drawn to HTML, as the production client's: outlined while off, filled while on,
// a check or its own icon before its name, and one that can't change disabled. One of the player's
// own, which only its ✕ takes out, shows the ✕ only while it can go.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import FilterChip from './FilterChip.svelte';
import { ICONS } from './icons';

/** The chip's HTML, without the markers Svelte leaves for hydration. */
const draw = (props: Record<string, unknown>): string =>
	render(FilterChip, { props: props as never }).body.replace(/<!--.*?-->/g, '');

/** The chip's own element, as it opens. */
const opening = (html: string): string =>
	/<(?:button|span)[^>]*class="chip[^"]*"[^>]*>/.exec(html)?.[0] ?? '';

/** Whether the chip's own element has `name` among its classes. */
const hasClass = (html: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(opening(html));

const press = () => {};
const STAR = ICONS.star;

describe('FilterChip', () => {
	it('is outlined while off: a button, not pressed, with its name and no check', () => {
		const html = draw({ label: 'Animals', on: false, onpress: press });
		expect(opening(html)).toMatch(/^<button type="button" class="chip[\s"]/);
		expect(hasClass(html, 'on')).toBe(false);
		expect(opening(html)).toContain('aria-pressed="false"');
		expect(opening(html)).not.toMatch(/\sdisabled[\s>=]/);
		expect(html).toMatch(/<span class="name[^"]*">Animals<\/span>/);
		expect(html).not.toContain(ICONS.check.d);
	});

	it('is filled with a check before its name while on', () => {
		const html = draw({ label: 'Animals', on: true, onpress: press });
		expect(hasClass(html, 'on')).toBe(true);
		expect(opening(html)).toContain('aria-pressed="true"');
		expect(html).toContain(ICONS.check.d);
	});

	it('can’t be pressed while it can’t change, on or off', () => {
		for (const on of [true, false]) {
			const html = draw({ label: 'Animals', on, disabled: true, onpress: press });
			expect(opening(html), String(on)).toMatch(/\sdisabled[\s>=]/);
			expect(opening(html), String(on)).toContain(`aria-pressed="${on}"`);
		}
	});

	it('shows its own icon before its name, on and off, in place of the check', () => {
		for (const on of [true, false]) {
			const html = draw({ label: 'Science', on, icon: STAR, onpress: press });
			expect(html, String(on)).toContain(STAR.d);
			expect(html, String(on)).not.toContain(ICONS.check.d);
			expect(hasClass(html, 'lead'), String(on)).toBe(true);
		}
	});

	it('takes one of the player’s own out only by its ✕, which shows only while it can go', () => {
		const removable = draw({
			label: 'Pizza toppings',
			on: true,
			onremove: press,
			removeLabel: 'Remove Pizza toppings',
		});
		expect(opening(removable)).toMatch(/^<span class="chip on own[\s"]/);
		expect(removable).toContain(ICONS.check.d);
		expect(removable).toMatch(
			/<span class="name[^"]*">Pizza toppings<\/span>\s*<button type="button" class="remove[^"]*" aria-label="Remove Pizza toppings">/,
		);
		expect(removable).toContain(ICONS.close.d);
		const kept = draw({
			label: 'Pizza toppings',
			on: true,
			disabled: true,
			onremove: press,
			removeLabel: 'Remove Pizza toppings',
		});
		expect(opening(kept)).toMatch(/^<span class="chip on own off[\s"]/);
		expect(kept).not.toContain('<button');
		expect(kept).not.toContain(ICONS.close.d);
	});
});
