// The switch drawn to HTML: a switch screen readers hear on or off, named by its label or by the
// words beside it, out of reach while it can't be turned, and busy while a press is on its way.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Switch from './Switch.svelte';

type Props = Omit<Parameters<typeof Switch>[1], 'onchange'>;

/** The switch's opening tag. */
function opening(props: Props): string {
	const html = render(Switch, { props: { onchange() {}, ...props } }).body;
	return html.slice(html.indexOf('<button'), html.indexOf('>', html.indexOf('<button')) + 1);
}

describe('Switch', () => {
	it('is a switch, heard on or off', () => {
		expect(opening({ on: true, label: 'Hide the plaza' })).toMatch(
			/role="switch"[^>]*aria-checked="true"/,
		);
		expect(opening({ on: false, label: 'Hide the plaza' })).toContain('aria-checked="false"');
	});

	it('is named by its label, or by the words beside it', () => {
		expect(opening({ on: false, label: 'Hide the plaza' })).toContain(
			'aria-label="Hide the plaza"',
		);
		const beside = opening({ on: false, id: 'hide', labelledby: 'hide-title' });
		expect(beside).toContain('id="hide"');
		expect(beside).toContain('aria-labelledby="hide-title"');
		expect(beside).not.toContain('aria-label=');
	});

	it('is out of reach while it can’t be turned', () => {
		expect(opening({ on: true, label: 'x', disabled: true })).toMatch(/\sdisabled[\s=>]/);
		expect(opening({ on: true, label: 'x' })).not.toMatch(/\sdisabled[\s=>]/);
	});

	it('says it’s busy while a press is on its way, still in the focus’s reach', () => {
		const busy = opening({ on: true, label: 'x', busy: true });
		expect(busy).toContain('aria-busy="true"');
		expect(busy).not.toMatch(/\sdisabled[\s=>]/);
		expect(opening({ on: true, label: 'x' })).not.toContain('aria-busy');
	});
});
