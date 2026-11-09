// The compact chip drawn to HTML, as the production client's: an icon and a label on one line, which
// says nothing but its label to a screen reader.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import CompactChip from './CompactChip.svelte';
import { ICONS } from './icons';

/** The chip's HTML, without the markers Svelte leaves for hydration. */
const draw = (props: Record<string, unknown>): string =>
	render(CompactChip, { props: props as never }).body.replace(/<!--.*?-->/g, '');

describe('CompactChip', () => {
	it('draws its icon, hidden from screen readers, before its label', () => {
		const html = draw({ icon: ICONS.star, label: 'Science' });
		expect(html).toMatch(/^<span class="chip[^"]*">/);
		expect(html).toMatch(
			new RegExp(
				`<span class="mark[^"]*"><svg[^>]*aria-hidden="true"[^>]*><path d="${ICONS.star.d}"></path></svg></span>\\s*<span class="label[^"]*">Science</span>`,
			),
		);
	});
});
