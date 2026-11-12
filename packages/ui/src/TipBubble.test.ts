// The tip's bubble drawn to HTML: its words, and the id what it's about names it by.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TipBubble from './TipBubble.svelte';

const draw = (props: Parameters<typeof TipBubble>[1]) =>
	render(TipBubble, { props }).body.replace(/<!--.*?-->/g, '');

describe('TipBubble', () => {
	it('shows its words, by the id that names it as what it says', () => {
		const html = draw({ id: 'play-tip', text: 'Press Play to sit at the table' });
		expect(html).toMatch(/^<p id="play-tip" class="tip[^"]*">Press Play to sit at the table<\/p>$/);
	});

	it('needs no id where nothing names it', () => {
		expect(draw({ text: 'Tap a seat' })).not.toContain(' id=');
	});
});
