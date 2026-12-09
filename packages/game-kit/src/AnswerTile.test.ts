// The answer tile drawn to HTML, in each of its looks: the gradient and the letter of its place, the
// option's words, the ring and the mark of how it stands, the faces of who picked it, the audience's
// seat as its crowd, and what a screen reader says of it. One the player may press is a button, and
// stays one once spent, which a press no longer reaches; one at the reveal isn't.
import { translator } from '@partydita/core';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AnswerTile from './AnswerTile.svelte';
import type { GameSeat } from './context';
import { ICONS } from './icons';
import { TILE_LOOKS, tileMark, type TileLook } from './tile';

const kit = translator('en');
const es = translator('es');

/** One who picked a tile, by id, with their seat. */
const picker = (id: string): { id: string; seat: GameSeat } => ({
	id,
	seat: {
		id,
		name: id,
		avatar: null,
		character: { body: 'pink', accessory: 'none', accent: 'pink' },
		bot: false,
		away: false,
	},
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

/** Whether `tag` has `name` among its classes. */
const classed = (tag: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(tag);

/** Whether the tile as drawn is faded, as what can't be used. */
const faded = (html: string): boolean => classed(fillOf(html), 'faded');

/** The ring out of the tile's edge, by its tone, or null where it has none. */
const ringOf = (html: string): string | null =>
	/<span class="ring (selected|success|danger)[\s"]/.exec(html)?.[1] ?? null;

const pick = () => {};

describe('AnswerTile', () => {
	it('draws an open option in its place’s gradient, with its letter and its words, to press', () => {
		const html = draw('open', { place: 1, onpick: pick });
		expect(opening(html)).toMatch(/^<button type="button"/);
		expect(opening(html)).toContain('aria-label="Option B: Paris"');
		expect(opening(html)).toContain('aria-pressed="false"');
		expect(opening(html)).toContain('aria-disabled="false"');
		expect(opening(html)).toContain('data-place="1"');
		expect(fillOf(html)).toContain('--fill: var(--ui-option-2)');
		expect(html).toMatch(/<span class="letter[^"]*"[^>]*>B<\/span>/);
		expect(html).toMatch(/<span class="text[^"]*">Paris<\/span>/);
		expect(faded(html)).toBe(false);
		expect(ringOf(html)).toBeNull();
	});

	it('rings the player’s pick out of its edge, with its mark, in its own gradient, pressed and spent', () => {
		const html = draw('mine', { place: 2, onpick: pick });
		expect(ringOf(html)).toBe('selected');
		expect(opening(html)).toContain('aria-pressed="true"');
		expect(opening(html)).toContain('aria-disabled="true"');
		expect(opening(html)).toContain('aria-label="Option C: Paris. Your answer"');
		expect(fillOf(html)).toContain('--fill: var(--ui-option-3)');
		expect(html).toContain(ICONS.radioChecked.d);
		expect(faded(html)).toBe(false);
	});

	it('fades the others once spent, still a button, so the d-pad keeps its place', () => {
		const html = draw('dimmed', { place: 3, onpick: pick });
		expect(opening(html)).toMatch(/^<button type="button"/);
		expect(opening(html)).not.toMatch(/\sdisabled[\s>=]/);
		expect(opening(html)).toContain('aria-disabled="true"');
		expect(opening(html)).toContain('aria-pressed="false"');
		expect(opening(html)).toContain('data-place="3"');
		expect(faded(html)).toBe(true);
		expect(ringOf(html)).toBeNull();
		expect(fillOf(html)).toContain('--fill: var(--ui-option-4)');
	});

	it('rings the right answer at the reveal in success, with its check, in its place’s gradient, as no button', () => {
		const html = draw('right', { place: 0 });
		expect(opening(html)).toMatch(/^<div/);
		expect(opening(html)).toContain('role="img"');
		expect(opening(html)).toContain('aria-label="Option A: Paris. Right answer"');
		expect(opening(html)).not.toContain('aria-pressed');
		expect(ringOf(html)).toBe('success');
		expect(fillOf(html)).toContain('--fill: var(--ui-option-1)');
		expect(html).toContain(ICONS.checkCircle.d);
		expect(faded(html)).toBe(false);
	});

	it('rings the player’s wrong one in danger, with its cross, and fades every other', () => {
		const wrong = draw('wrong', { place: 1 });
		expect(ringOf(wrong)).toBe('danger');
		expect(fillOf(wrong)).toContain('--fill: var(--ui-option-2)');
		expect(opening(wrong)).toContain('aria-label="Option B: Paris. Your answer"');
		expect(wrong).toContain(ICONS.cancel.d);
		const neutral = draw('neutral', { place: 1 });
		expect(faded(neutral)).toBe(true);
		expect(ringOf(neutral)).toBeNull();
		expect(fillOf(neutral)).toContain('--fill: var(--ui-option-2)');
		expect(opening(neutral)).toContain('aria-label="Option B: Paris"');
		for (const look of ['open', 'dimmed', 'neutral'] as const) {
			const html = draw(look);
			for (const mark of [ICONS.checkCircle, ICONS.cancel, ICONS.radioChecked]) {
				expect(html, look).not.toContain(mark.d);
			}
		}
	});

	it('tells each look apart by more than its color: a ring, a mark or a fade, each its own', () => {
		const told = (['mine', 'dimmed', 'right', 'wrong'] as const).map((look) => {
			const html = draw(look, { place: 2 });
			const mark = [ICONS.checkCircle, ICONS.cancel, ICONS.radioChecked].find((icon) =>
				html.includes(icon.d),
			);
			return `${ringOf(html) ?? ''}/${mark?.d ?? ''}/${String(faded(html))}`;
		});
		expect(new Set(told).size).toBe(told.length);
	});

	it('keeps its mark’s room in every look, marked or not, so that a pick changes how it looks, never its size', () => {
		const marks = [ICONS.checkCircle, ICONS.cancel, ICONS.radioChecked];
		const rooms = TILE_LOOKS.map((look) => {
			const html = draw(look, { onpick: pick });
			const room = /<span class="mark\b[^"]*"([^>]*)>([\s\S]*?)<\/span>/.exec(html);
			const marked = marks.some((mark) => (room?.[2] ?? '').includes(mark.d));
			expect(marked, look).toBe(tileMark(look) !== null);
			// The room, as wide whatever it holds.
			return room?.[1] ?? null;
		});
		expect(rooms.every((room) => room !== null)).toBe(true);
		expect(new Set(rooms).size).toBe(1);
	});

	it('shows up to four faces of who picked it, each ringed, then how many more', () => {
		const four = draw('right', { pickers: ['a', 'b', 'c', 'd'].map(picker) });
		expect(four.match(/class="picker[\s"]/g)).toHaveLength(4);
		expect(four).not.toContain('class="more');
		const six = draw('neutral', { pickers: ['a', 'b', 'c', 'd', 'e', 'f'].map(picker) });
		expect(six.match(/class="picker[\s"]/g)).toHaveLength(4);
		expect(six).toMatch(/<span class="more[^"]*">\+2<\/span>/);
		expect(draw('neutral')).not.toMatch(/class="picker[\s"]/);
	});

	it('draws the audience’s seat among who picked it as its crowd, never an empty face', () => {
		const html = draw('right', {
			pickers: [
				picker('a'),
				{ id: AUDIENCE_SEAT, seat: undefined },
				{ id: 'p-gone', seat: undefined },
			],
		});
		expect(html.match(/class="picker[\s"]/g)).toHaveLength(3);
		expect(html.match(/class="crowd[\s"]/g)).toHaveLength(1);
		expect(html).toContain(`<path d="${ICONS.groups.d}"`);
	});

	it('says what it is in Spanish', () => {
		const html = draw('right', { place: 3, language: es });
		expect(opening(html)).toContain(
			`aria-label="${es('kit.option', { letter: 'D', text: 'Paris' })}. ${es('kit.rightAnswer')}"`,
		);
	});
});
