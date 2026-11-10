// The points chip, drawn to HTML: the player's total, or "Points" for one who doesn't play; and where
// it floats what the player gains: beside it, within its row and the room the row leaves it, in a
// game's header, whose title keeps the room over the row, and over its end elsewhere, as in the
// Zapping's banner, where the controls beside it keep that room. Where in that room a gain lands,
// by its width, takes a browser's layout: the tests check the room is there.
import { translator } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import HeaderFixture from './Header.fixture.svelte';
import { pointsOf } from './points';
import ScoreChip from './ScoreChip.svelte';

const kit = translator('en');

/** The chip's place, by its classes, with what it reads. */
const placeOf = (html: string): { classes: string[]; label: string } | undefined => {
	const match =
		/<span class="(place[^"]*)">[\s\S]*?<span class="label[^"]*">([\s\S]*?)<\/span>/.exec(html);
	if (match === null) return undefined;
	return {
		classes: (match[1] ?? '').split(/\s+/).filter((name) => !name.startsWith('svelte-')),
		label: (match[2] ?? '').replace(/<!--.*?-->/g, '').trim(),
	};
};

describe('the points chip', () => {
	it('reads the player’s total, or “Points” for one who doesn’t play', () => {
		const played = render(ScoreChip, { props: { kit, total: 2, onopen() {} } }).body;
		expect(placeOf(played)?.label).toBe(pointsOf(kit, 2));
		const watched = render(ScoreChip, { props: { kit, total: null, onopen() {} } }).body;
		expect(placeOf(watched)?.label).toBe(kit('kit.scores'));
	});

	it('floats what the player gains beside it in a game’s header, clear of the title over it', () => {
		const html = render(HeaderFixture, { props: { kit, total: 2 } }).body;
		expect(html).toContain('Hand 2/5');
		expect(placeOf(html)?.classes).toEqual(['place', 'beside']);
	});

	it('keeps what the player gains within the room its header’s row leaves beside it', () => {
		const html = render(HeaderFixture, { props: { kit, total: 2 } }).body.replace(
			/<!--.*?-->/g,
			'',
		);
		// The room comes right after the chip, within its place, and holds what it gains.
		expect(html).toMatch(/<\/button>\s*<span class="room[\s"]/);
	});

	it('floats it over its end elsewhere, as in the Zapping’s banner', () => {
		const html = render(ScoreChip, { props: { kit, total: 2, onopen() {} } }).body;
		expect(placeOf(html)?.classes).toEqual(['place']);
	});
});
