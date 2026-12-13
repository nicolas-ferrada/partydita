// A public room's last seconds in the plaza: big, in a disc, for the eyes alone, with "Go!" in a size
// that fits it.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import PlazaLastSeconds from './PlazaLastSeconds.svelte';

const draw = (last: number | 'go', text: string | number): string =>
	render(PlazaLastSeconds, { props: { last, text } }).body;

describe('a public room’s last seconds, big', () => {
	it('shows the second in a disc that screen readers skip', () => {
		const html = draw(3, 3);
		expect(html).toMatch(/<div class="last[^"]*" aria-hidden="true">/);
		expect(html).toMatch(/<span class="[^"]*big[^"]*">3<\/span>/);
		expect(html).not.toMatch(/class="[^"]*\bgo\b/);
	});

	it('shows “Go!” in its own size once the time is up', () => {
		expect(draw('go', 'Go!')).toMatch(/<span class="[^"]*big[^"]*go[^"]*">Go!<\/span>/);
	});
});
