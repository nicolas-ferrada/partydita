// The answer tile drawn to HTML, in each of its looks, as the production client draws Trivia's
// options: the color and the letter of its place, the option's words, the mark of how it stands,
// the faces of who picked it, the audience's seat as its crowd, and what a screen reader says of it.
// One the player may press is a button, and stays one once spent, which a press no longer reaches;
// one at the reveal isn't.
import { translator } from '@partydita/core';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AnswerTile from './AnswerTile.svelte';
import type { GameSeat } from './context';
import { ICONS } from './icons';
import type { TileLook } from './tile';

const kit = translator('en');

/** One who picked a tile, by id, with their seat. */
const picker = (id: string): { id: string; seat: GameSeat } => ({
	id,
	seat: { id, name: id, avatar: null, bot: false, away: false },
});

/** The tile's HTML, without the markers Svelte leaves for hydration. */
function draw(
	look: TileLook,
	{
		place = 0,
		pickers = [] as { id: string; seat: GameSeat | undefined }[],
		onpick = undefined as (() => void) | undefined,
		language = kit,
	} = {},
): string {
	return render(AnswerTile, {
		props: { kit: language, place, text: 'Paris', look, pickers, ...(onpick && { onpick }) },
	}).body.replace(/<!--.*?-->/g, '');
}

/** The tile's own element, as it opens. */
const opening = (html: string): string =>
	/<(?:button|div)[^>]*class="tile[^"]*"[^>]*>/.exec(html)?.[0] ?? '';

/** The tile as drawn, inside what a press reaches, as it opens. */
const fillOf = (html: string): string => /<span class="fill[^"]*"[^>]*>/.exec(html)?.[0] ?? '';

/** Whether the tile as drawn has `name` among its classes. */
const hasClass = (html: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(fillOf(html));

const pick = () => {};

describe('AnswerTile', () => {
	it('draws an open option in its place’s color, with its letter and its words, to press', () => {
		const html = draw('open', { place: 1, onpick: pick });
		expect(opening(html)).toMatch(/^<button type="button"/);
		expect(opening(html)).toContain('aria-label="Option B: Paris"');
		expect(opening(html)).toContain('aria-pressed="false"');
		expect(opening(html)).toContain('aria-disabled="false"');
		expect(opening(html)).toContain('data-place="1"');
		expect(fillOf(html)).toContain('var(--kit-sky)');
		expect(html).toMatch(/<span class="letter[^"]*"[^>]*>B<\/span>/);
		expect(html).toMatch(/<span class="text[^"]*">Paris<\/span>/);
		expect(hasClass(html, 'faded')).toBe(false);
		expect(hasClass(html, 'mine')).toBe(false);
	});

	it('rings the player’s pick, with its mark, pressed and spent', () => {
		const html = draw('mine', { place: 2, onpick: pick });
		expect(hasClass(html, 'mine')).toBe(true);
		expect(opening(html)).toContain('aria-pressed="true"');
		expect(opening(html)).toContain('aria-disabled="true"');
		expect(opening(html)).toContain('aria-label="Option C: Paris. Your answer"');
		expect(fillOf(html)).toContain('var(--kit-yellow)');
		expect(html).toContain(ICONS.radioChecked.d);
	});

	it('dims the others once spent, still a button, so the d-pad keeps its place', () => {
		const html = draw('dimmed', { place: 3, onpick: pick });
		expect(opening(html)).toMatch(/^<button type="button"/);
		expect(opening(html)).not.toMatch(/\sdisabled[\s>=]/);
		expect(opening(html)).toContain('aria-disabled="true"');
		expect(opening(html)).toContain('aria-pressed="false"');
		expect(opening(html)).toContain('data-place="3"');
		expect(hasClass(html, 'faded')).toBe(true);
		expect(fillOf(html)).toContain('var(--kit-lilac)');
	});

	it('draws the right answer at the reveal in mint, with its check, as no button', () => {
		const html = draw('right', { place: 0 });
		expect(opening(html)).toMatch(/^<div/);
		expect(opening(html)).toContain('role="img"');
		expect(opening(html)).toContain('aria-label="Option A: Paris. Right answer"');
		expect(opening(html)).not.toContain('aria-pressed');
		expect(fillOf(html)).toContain('var(--kit-mint)');
		expect(html).toContain(ICONS.checkCircle.d);
		expect(hasClass(html, 'faded')).toBe(false);
	});

	it('draws the player’s wrong one in coral, with its cross, and every other faded', () => {
		const wrong = draw('wrong', { place: 1 });
		expect(fillOf(wrong)).toContain('var(--kit-coral)');
		expect(opening(wrong)).toContain('aria-label="Option B: Paris. Your answer"');
		expect(wrong).toContain(ICONS.cancel.d);
		const neutral = draw('neutral', { place: 1 });
		expect(hasClass(neutral, 'faded')).toBe(true);
		expect(fillOf(neutral)).toContain('var(--kit-sky)');
		expect(opening(neutral)).toContain('aria-label="Option B: Paris"');
		for (const look of ['open', 'dimmed', 'neutral'] as const) {
			const html = draw(look);
			for (const mark of [ICONS.checkCircle, ICONS.cancel, ICONS.radioChecked]) {
				expect(html, look).not.toContain(mark.d);
			}
		}
	});

	it('shows up to four faces of who picked it, each ringed, then how many more', () => {
		const four = draw('right', { pickers: ['a', 'b', 'c', 'd'].map(picker) });
		expect(four.match(/class="ring[\s"]/g)).toHaveLength(4);
		expect(four).not.toContain('class="more');
		const six = draw('neutral', { pickers: ['a', 'b', 'c', 'd', 'e', 'f'].map(picker) });
		expect(six.match(/class="ring[\s"]/g)).toHaveLength(4);
		expect(six).toMatch(/<span class="more[^"]*">\+2<\/span>/);
		expect(draw('neutral')).not.toContain('class="ring');
	});

	it('draws the audience’s seat among who picked it as its crowd, never an empty face', () => {
		const html = draw('right', {
			pickers: [
				picker('a'),
				{ id: AUDIENCE_SEAT, seat: undefined },
				{ id: 'p-gone', seat: undefined },
			],
		});
		expect(html.match(/class="ring[\s"]/g)).toHaveLength(3);
		expect(html.match(/class="crowd[\s"]/g)).toHaveLength(1);
		expect(html).toContain(`<path d="${ICONS.groups.d}"`);
	});

	it('says what it is in Spanish', () => {
		const html = draw('right', { place: 3, language: translator('es') });
		expect(opening(html)).toContain('aria-label="Opción D: Paris. Respuesta correcta"');
	});
});
