// The host's end of the game, drawn to HTML: "End game" in the header, and the question it asks
// first, "Cancel" before ending it, and ending it only while the room is live.
import { translator } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import EndGameButton from './EndGameButton.svelte';
import EndGameDialog from './EndGameDialog.svelte';

const kit = translator('en');

const clean = (html: string): string => html.replace(/<!--.*?-->/g, '');

/** The buttons' words, and whether each is off, in order. */
const buttonsOf = (html: string): string[] =>
	[...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)]
		.filter(([, attributes]) => !(attributes ?? '').includes('aria-hidden="true"'))
		.map(([, attributes, words]) => {
			const said = (words ?? '').replace(/<[^>]+>/g, '').trim();
			return (attributes ?? '').includes('disabled') ? `${said} (off)` : said;
		});

describe('EndGameButton', () => {
	it('says “End game”, off while it can’t be pressed', () => {
		const on = clean(render(EndGameButton, { props: { kit, onclick() {} } }).body);
		expect(buttonsOf(on)).toEqual([kit('kit.endGame')]);
		const off = clean(render(EndGameButton, { props: { kit, disabled: true, onclick() {} } }).body);
		expect(buttonsOf(off)).toEqual([`${kit('kit.endGame')} (off)`]);
	});
});

describe('EndGameDialog', () => {
	const draw = (disabled: boolean): string =>
		clean(render(EndGameDialog, { props: { kit, disabled, onclose() {}, onend() {} } }).body);

	it('asks first, with “Cancel” before “End game”', () => {
		const html = draw(false);
		expect(html).toContain(kit('kit.endAsk'));
		expect(buttonsOf(html)).toEqual([kit('kit.cancel'), kit('kit.endGame')]);
	});

	it('ends nothing while the room opens again', () => {
		expect(buttonsOf(draw(true))).toEqual([kit('kit.cancel'), `${kit('kit.endGame')} (off)`]);
	});
});
