// The arrows at the ends of the host's strip, drawn to HTML: one at each end, a pointer's, out of
// the Tab order and hidden from screen readers, and neither shown until the strip says it has more
// that way.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import StripArrows from './StripArrows.svelte';

describe('the strip’s arrows', () => {
	it('are one at each end, a pointer’s, hidden until the strip has more that way', () => {
		const html = render(StripArrows, { props: { strip: {} as HTMLElement } }).body;
		const arrows = html.match(/<button[^>]*class="arrow[^"]*"[^>]*>/g) ?? [];
		expect(arrows).toHaveLength(2);
		expect(arrows[0]).toMatch(/class="arrow before\b/);
		expect(arrows[1]).toMatch(/class="arrow after\b/);
		for (const arrow of arrows) {
			expect(arrow).toContain('tabindex="-1"');
			expect(arrow).toContain('aria-hidden="true"');
			expect(arrow).not.toMatch(/\bshown\b/);
		}
	});
});
