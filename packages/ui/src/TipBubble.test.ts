// The tip's bubble drawn to HTML: its words, the id what it's about names them by, and its close
// button where it closes.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TipBubble from './TipBubble.svelte';

const draw = (props: Parameters<typeof TipBubble>[1]) =>
	render(TipBubble, { props }).body.replace(/<!--.*?-->/g, '');

describe('TipBubble', () => {
	it('shows its words, by the id that names them as what it says', () => {
		const html = draw({ id: 'play-tip', text: 'Start here' });
		expect(html).toMatch(/<p id="play-tip"[^>]*>Start here<\/p>/);
	});

	it('needs no id where nothing names it', () => {
		expect(draw({ text: 'Tap a seat' })).not.toContain(' id=');
	});

	it('has no button where it doesn’t close', () => {
		expect(draw({ text: 'Tap a seat' })).not.toContain('<button');
	});

	it('closes from a round button named for screen readers, outside the words it describes', () => {
		const html = draw({
			id: 'play-tip',
			text: 'Start here',
			close: 'Close the tip',
			onClose: () => {},
		});
		expect(html).toMatch(
			/<p id="play-tip"[^>]*>Start here<\/p>\s*<button[^>]*aria-label="Close the tip"/,
		);
	});
});
