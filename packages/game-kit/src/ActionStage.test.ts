// An action game's stage, drawn to HTML: one button over the whole place, named for screen readers,
// which the keyboard reaches, and which a finger can neither scroll nor zoom. HTML drawn on a server
// has no presses, so what one does is measured in a browser.
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ActionStage from './ActionStage.svelte';

const children = createRawSnippet((size: () => number) => ({
	render: () => `<span class="drawn">${size()}</span>`,
}));
const side = createRawSnippet((at: () => string) => ({
	render: () => `<span class="hearts ${at()}"></span>`,
}));

function drawn(props: { side?: typeof side } = {}): string {
	return render(ActionStage, {
		props: {
			label: 'Tap when it turns green',
			clock: { now: () => null },
			onInput() {},
			children,
			...props,
		},
	}).body;
}

describe('ActionStage', () => {
	it('is one button the keyboard reaches, named in the game’s words', () => {
		const html = drawn();
		const start = html.indexOf('<div');
		const stage = html.slice(start, html.indexOf('>', start) + 1);
		expect(stage).toContain('role="button"');
		expect(stage).toContain('tabindex="0"');
		expect(stage).toContain('aria-label="Tap when it turns green"');
	});

	it('draws the game in the square, and the slot only where the game fills it', () => {
		expect(drawn()).toContain('class="drawn"');
		expect(drawn()).not.toContain('class="side');
		// Beside the square in a place not measured yet, as on a server.
		expect(drawn({ side })).toContain('class="hearts beside"');
	});

	it('lets a finger on it neither scroll nor zoom the page', () => {
		const source = readFileSync(new URL('./ActionStage.svelte', import.meta.url), 'utf8');
		const rule = source.slice(
			source.indexOf('\t.stage {'),
			source.indexOf('}', source.indexOf('\t.stage {')),
		);
		expect(rule).toContain('touch-action: none;');
	});
});
