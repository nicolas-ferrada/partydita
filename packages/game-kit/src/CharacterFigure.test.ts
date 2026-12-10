// A character's flat drawing, drawn to markup: the body in its color and the pieces in its accent,
// smiling as the plaza's unless a game asks for effort, joy or a knock-out, and what it wears on its
// head on it, off it, or alone.
import type { Character } from '@partydita/protocol';
import { ACCENT_COLORS, BODY_COLORS } from '@partydita/ui/characterColors';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import CharacterFigure from './CharacterFigure.svelte';

/** `props` drawn to markup, without Svelte's markers. */
function draw(props: Parameters<typeof CharacterFigure>[1]): string {
	return render(CharacterFigure, { props }).body.replace(/<!--.*?-->/gs, '');
}

const LUNA: Character = { body: 'coral', accessory: 'beanie', accent: 'sky' };
const MASKED: Character = { ...LUNA, face: 'mask' };

// What each face draws, as its strokes' paths: the smile, effort's shut eyes and its mouth, joy's
// curved eyes and open mouth, and the crossed eyes of a knock-out.
const SMILE = 'M53.8 89Q60 96 66.2 89';
const SHUT = 'M38 70L53 77L38 84';
const STRAIN = 'M54 93H66';
const CURVED = 'M37 80Q46.2 68 55.4 80';
const OPEN = 'M50 88Q60 104 70 88Z';
const CROSSED = 'M39 70L53 84M53 70L39 84';
// The beanie's crown, and the body's outline.
const BEANIE = 'M27.4 62A32.6 34.3 0 0 1 92.6 62Z';
const OUTLINE = 'M60 124.4C80 124.4';

/** How many cheeks it draws, in the plaza's pink, see-through. */
const cheeksIn = (html: string): number =>
	html.match(new RegExp(`<ellipse[^>]*cy="92"[^>]*fill="${BODY_COLORS.pink}"`, 'g'))?.length ?? 0;

describe('CharacterFigure', () => {
	it('draws the body in its color and what it wears in its accent', () => {
		const html = draw({ character: LUNA });
		expect(html).toContain(`fill="${BODY_COLORS.coral}"`);
		expect(html).toMatch(new RegExp(`d="${BEANIE}" fill="${ACCENT_COLORS.sky}"`));
		expect(html).toContain(OUTLINE);
	});

	it('smiles as the plaza draws it, with its pupils and cheeks, unless a game asks otherwise', () => {
		const html = draw({ character: LUNA });
		expect(html).toContain(SMILE);
		expect(html).toContain('r="7"');
		expect(cheeksIn(html)).toBe(2);
		expect(draw({ character: LUNA, expression: 'happy' })).toBe(html);
	});

	it('strains with its eyes shut and its cheeks puffed', () => {
		const html = draw({ character: LUNA, expression: 'effort' });
		expect(html).toContain(SHUT);
		expect(html).toContain(STRAIN);
		expect(html).not.toContain(SMILE);
		expect(html).toMatch(/rx="9" ry="6"[^>]*fill-opacity="0.8"/);
		expect(cheeksIn(html)).toBe(2);
	});

	it('beams with its eyes curved shut and its mouth open', () => {
		const html = draw({ character: LUNA, expression: 'joy' });
		expect(html).toContain(CURVED);
		expect(html).toContain(OPEN);
		expect(html).not.toContain(SMILE);
		expect(cheeksIn(html)).toBe(2);
	});

	it('is knocked out with its eyes crossed and no cheeks', () => {
		const html = draw({ character: LUNA, expression: 'ko' });
		expect(html).toContain(CROSSED);
		expect(html).not.toContain(SMILE);
		expect(cheeksIn(html)).toBe(0);
	});

	it('shows the face’s eyes through a mask’s holes, and the mask’s own where it smiles', () => {
		const smiling = draw({ character: MASKED });
		expect(smiling).toContain('r="5.6"');
		const straining = draw({ character: MASKED, expression: 'effort' });
		expect(straining).not.toContain('r="5.6"');
		expect(straining.match(new RegExp(SHUT, 'g'))?.length).toBe(2);
	});

	it('draws what it wears on its head off it, or alone, as knocked off', () => {
		const off = draw({ character: LUNA, hat: 'off' });
		expect(off).toContain(OUTLINE);
		expect(off).not.toContain(BEANIE);
		const only = draw({ character: LUNA, hat: 'only' });
		expect(only).toContain(BEANIE);
		expect(only).not.toContain(OUTLINE);
		expect(only).not.toContain(SMILE);
	});

	it('draws nothing alone for one who wears nothing on the head', () => {
		const html = draw({ character: { ...LUNA, accessory: 'none' }, hat: 'only' });
		expect(html).not.toContain('<path');
		expect(html).not.toContain('<ellipse');
	});
});
