// A game's rules, drawn to HTML: its numbered lines, and the game's credit under them only where it
// has one.
import { translator } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import RulesDialog from './RulesDialog.svelte';

const kit = translator('en');

const RULES = ['Write a phrase.', 'Draw it.'];

const draw = (credit?: string): string =>
	render(RulesDialog, { props: { kit, rules: RULES, credit, onclose() {} } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

describe('RulesDialog', () => {
	it('shows the game’s credit under its rules', () => {
		const html = draw('Doodles: someone’s, CC BY 4.0.');
		expect(html).toContain('<p class="credit');
		expect(html.indexOf('Doodles: someone’s, CC BY 4.0.')).toBeGreaterThan(
			html.indexOf('Draw it.'),
		);
	});

	it('shows no credit for a game without one', () => {
		const html = draw();
		expect(html).toContain('Draw it.');
		expect(html).not.toContain('class="credit');
	});
});
