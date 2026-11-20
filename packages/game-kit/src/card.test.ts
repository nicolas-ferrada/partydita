// The pieces every game's card draws its scene with, and what a scene may hold: the plaza's ink
// outline, a sparkle, heavy letters, and shapes alone, since the table's choice draws a scene in
// the page as it is.
import { describe, expect, it } from 'vitest';
import { inked, letters, PROP, sceneProblems, SCENE, sparkle } from './card';
import { PALETTE } from './palette';

describe('a card’s scene', () => {
	it('is drawn on a square 120 units wide', () => {
		expect(SCENE).toBe(120);
	});

	it('outlines in the plaza’s ink, as the plaza does, 3.5 units thick unless it says', () => {
		expect(inked()).toBe(
			`stroke="${PROP.ink}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`,
		);
		expect(inked(2.5)).toContain('stroke-width="2.5"');
	});

	it('places a white sparkle where it says, at the size it says', () => {
		const one = sparkle(18, 20, 1.1);
		expect(one).toMatch(/^<path [^>]*\/>$/);
		expect(one).toContain('transform="translate(18,20) scale(1.1)"');
		expect(one).toContain('fill="#fff"');
		expect(sparkle(100, 18)).toContain('scale(1)');
	});

	it('writes heavy letters centered where it says, in the plaza’s ink unless it says', () => {
		const ten = letters(55, 58, 30, '10');
		expect(ten).toMatch(/^<text [^>]*>10<\/text>$/);
		for (const attribute of [
			'x="55"',
			'y="58"',
			'font-size="30"',
			'font-weight="900"',
			'text-anchor="middle"',
			`fill="${PROP.ink}"`,
		]) {
			expect(ten).toContain(attribute);
		}
		expect(letters(37, 53.5, 17, 'A', PALETTE.pink, 'opacity=".5"')).toContain(
			`fill="${PALETTE.pink}" opacity=".5"`,
		);
	});

	it('paints the plaza’s ink and the props the palette has no color for as the plaza does', () => {
		expect(PROP).toEqual({ ink: '#1D1440', wood: '#C98042', cream: '#FFF6E8' });
	});

	it('draws its pieces as shapes alone', () => {
		expect(sceneProblems(inked() + sparkle(1, 2) + letters(1, 2, 3, '?'))).toEqual([]);
	});

	it('holds nothing Discord’s policy refuses, nothing that runs and nothing that loads', () => {
		const cases: [string, string][] = [
			['<rect style="fill:red"/>', 'a style attribute'],
			['<style>rect{fill:red}</style>', 'a style element'],
			['<script>alert(1)</script>', 'a script'],
			['<rect onclick="go()"/>', 'an event handler'],
			['<a href="https://example.com"><rect/></a>', 'a link'],
			['<image href="pic.png"/>', 'a link'],
			['<use xlink:href="#a"/>', 'a link'],
			['<rect fill="url(https://example.com/a.svg#p)"/>', 'a reference'],
			['<linearGradient id="sky"/>', 'an id'],
			['<foreignObject><p>hi</p></foreignObject>', 'foreign content'],
			['<svg viewBox="0 0 120 120"><rect/></svg>', 'an svg of its own'],
		];
		for (const [scene, problem] of cases) expect(sceneProblems(scene), scene).toEqual([problem]);
	});
});
