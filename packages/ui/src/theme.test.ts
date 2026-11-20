// The theme: every pair of words on their ground and every control's edge on its own, measured from
// the tokens with WCAG 2.2's contrast, so that a token changed later can't break one quietly; and
// the custom properties the page reads, a phone's and a computer's, written on its root.
import { describe, expect, it } from 'vitest';
import { applyScale, applyTheme } from './applyTheme';
import {
	ACCENT,
	BOKEH,
	COLOR,
	type ColorName,
	MOTION,
	OPTIONS,
	PROP,
	RADIUS,
	rgbOf,
	SHADE,
	shadeOf,
	SIZE,
	SKY,
	themeProperties,
	TYPE,
} from './theme';

/** WCAG's relative luminance of a color written #RRGGBB. */
function luminance(hex: string): number {
	const value = Number.parseInt(hex.slice(1), 16);
	const [r, g, b] = [16, 8, 0].map((shift) => {
		const channel = ((value >> shift) & 255) / 255;
		return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
	}) as [number, number, number];
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG's contrast ratio between two colors, from 1 to 21. */
function contrast(one: string, other: string): number {
	const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a) as [
		number,
		number,
	];
	return (light + 0.05) / (dark + 0.05);
}

/** `over` seen through at `alpha` on `under`, as the page blends them, written #RRGGBB. */
function blend(over: string, alpha: number, under: string): string {
	const channels = (hex: string) =>
		[16, 8, 0].map((shift) => (Number.parseInt(hex.slice(1), 16) >> shift) & 255);
	const [top, bottom] = [channels(over), channels(under)];
	return `#${top
		.map((channel, i) => Math.round(channel * alpha + (bottom[i] ?? 0) * (1 - alpha)))
		.map((channel) => channel.toString(16).padStart(2, '0'))
		.join('')}`;
}

/** Words of any size. */
const WORDS = 4.5;
/** A control's edge or ring, against what's around it. */
const EDGE = 3;

interface Pair {
	readonly name: string;
	readonly front: string;
	readonly back: string;
	readonly least: number;
}

const pair = (front: ColorName, back: ColorName, least = WORDS): Pair => ({
	name: `${front} on ${back}`,
	front: COLOR[front],
	back: COLOR[back],
	least,
});

const SKY_STOPS = ['skyTop', 'skyMiddle', 'skyBottom'] as const;
const GROUNDS = [...SKY_STOPS, 'surface', 'raised', 'sheet', 'sunken'] as const;

/** Each stop of the sky with each bokeh circle over it, at the bokeh's strength. */
const UNDER_BOKEH = SKY_STOPS.flatMap((stop) =>
	BOKEH.colors.map((color) => ({
		name: `${stop} under ${color}`,
		back: blend(color, BOKEH.strength, COLOR[stop]),
	})),
);

/** The design's list: every pair a screen draws, and the least it must reach. */
const PAIRS: readonly Pair[] = [
	// Words and quieter words, on every ground.
	...GROUNDS.map((ground) => pair('text', ground)),
	...GROUNDS.map((ground) => pair('muted', ground)),
	...UNDER_BOKEH.flatMap(({ name, back }) =>
		(['text', 'muted'] as const).map((front) => ({
			name: `${front} on ${name}`,
			front: COLOR[front],
			back,
			least: WORDS,
		})),
	),
	// Words on every bright fill are ink.
	...(['primary', 'link', 'tip', 'success', 'danger'] as const).map((fill) => pair('ink', fill)),
	...OPTIONS.flat().map((stop) => ({
		name: `ink on the option's ${stop}`,
		front: COLOR.ink,
		back: stop,
		least: WORDS,
	})),
	// A link only on a sheet, a card or the sky's top half.
	...(['sheet', 'surface', 'skyTop'] as const).map((ground) => pair('link', ground)),
	// Danger as words, the primary's and success's words, on a surface, a sheet or the sky.
	...(['sheet', 'surface', ...SKY_STOPS] as const).flatMap((ground) => [
		pair('dangerWords', ground),
		pair('primary', ground),
		pair('success', ground),
	]),
	// The light surfaces.
	pair('qrDark', 'qrLight'),
	{
		name: 'a red card’s rank on its face',
		front: ACCENT.red,
		back: COLOR.cardFace,
		least: WORDS,
	},
	// Edges: a field's on what it sits on, and the focus ring and a choice's ring on every ground.
	...(['sunken', 'sheet', 'surface'] as const).map((ground) => pair('border', ground, EDGE)),
	...GROUNDS.map((ground) => pair('ring', ground, EDGE)),
	...GROUNDS.map((ground) => pair('selected', ground, EDGE)),
];

describe('contrast', () => {
	it('measures as WCAG does, to the design’s own figures', () => {
		expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
		expect(contrast(COLOR.text, COLOR.text)).toBe(1);
		expect(contrast(COLOR.text, COLOR.skyBottom)).toBeCloseTo(6.41, 2);
		expect(contrast(COLOR.muted, COLOR.raised)).toBeCloseTo(4.51, 2);
		expect(contrast(COLOR.ink, ACCENT.violet)).toBeCloseTo(4.66, 2);
		expect(contrast(COLOR.link, COLOR.skyBottom)).toBeCloseTo(4.38, 2);
		expect(contrast(COLOR.muted, blend(ACCENT.yellow, 0.24, COLOR.skyBottom))).toBeCloseTo(3.44, 1);
	});

	it.each(PAIRS.map((each) => [each.name, each] as const))('%s', (_, { front, back, least }) => {
		expect(contrast(front, back)).toBeGreaterThanOrEqual(least);
	});

	it('holds no pair twice', () => {
		const names = PAIRS.map(({ name }) => name);
		expect(new Set(names).size).toBe(names.length);
	});
});

describe('themeProperties', () => {
	/** A name in the theme's data as its custom property writes it. */
	const kebab = (name: string): string =>
		name.replace(/[A-Z]/g, (upper) => `-${upper.toLowerCase()}`);
	const phone = themeProperties('phone');
	const computer = themeProperties('computer');

	it('gives every role and accent, each with its triplet for an alpha', () => {
		expect(phone['--ui-sky-top']).toBe('#4B3A85');
		expect(phone['--ui-sky-top-rgb']).toBe('75 58 133');
		expect(phone['--ui-danger-words']).toBe(COLOR.dangerWords);
		expect(phone['--ui-accent-violet']).toBe(ACCENT.violet);
		expect(phone['--ui-accent-pink-rgb']).toBe('255 93 162');
		for (const name of Object.keys(COLOR)) {
			const property = `--ui-${kebab(name)}`;
			expect(phone[property]).toMatch(/^#[0-9A-F]{6}$/);
			expect(phone[`${property}-rgb`]).toMatch(/^\d+ \d+ \d+$/);
		}
	});

	it('gives the plaza’s own colors, each with its triplet, for the 2D plaza’s table', () => {
		for (const [name, color] of Object.entries(PROP)) {
			expect(phone[`--ui-prop-${name}`]).toBe(color);
			expect(phone[`--ui-prop-${name}-rgb`]).toBe(rgbOf(color));
		}
		expect(phone['--ui-prop-wood-rgb']).toBe('201 128 66');
	});

	it('writes the shades, the sky, the options and the bokeh as CSS draws them', () => {
		expect(phone['--ui-veil']).toBe('rgb(30 15 60 / 45%)');
		expect(phone['--ui-shadow']).toBe(shadeOf(SHADE.shadow));
		expect(phone['--ui-key-on-primary']).toBe('rgb(58 15 36 / 14%)');
		expect(phone['--ui-sky']).toBe(
			'linear-gradient(180deg, #4B3A85 0%, #643F86 55%, #7E4782 100%)',
		);
		expect(SKY).toHaveLength(3);
		expect(phone['--ui-title-shade']).toBe(
			'linear-gradient(90deg, rgb(30 15 60 / 78%) 0%, rgb(30 15 60 / 45%) 38%, rgb(30 15 60 / 0%) 60%)',
		);
		expect(phone['--ui-option-3']).toBe(
			`linear-gradient(135deg, ${COLOR.success} 0%, ${ACCENT.teal} 100%)`,
		);
		expect(phone['--ui-bokeh-4']).toBe(ACCENT.sky);
		expect(phone['--ui-bokeh-strength']).toBe('0.08');
		expect(phone['--ui-lift-2']).toBe('0 10px 30px rgb(30 10 50 / 40%)');
		expect(phone['--ui-lift-sheet']).toBe('0 -10px 30px rgb(30 10 50 / 40%)');
		expect(phone['--ui-disabled']).toBe('0.4');
		expect(phone['--ui-fade']).toBe(`${MOTION.fade}ms`);
		expect(computer['--ui-fade']).toBe(phone['--ui-fade']);
	});

	it('takes each layout’s radii, type and sizes, and one value where both share it', () => {
		expect(phone['--ui-radius-sheet']).toBe('28px');
		expect(computer['--ui-radius-sheet']).toBe('18px');
		expect(phone['--ui-radius-button-small']).toBe('14px');
		expect(computer['--ui-radius-button-small']).toBe('10px');
		expect(phone['--ui-radius-bar']).toBe(computer['--ui-radius-bar']);
		expect(phone['--ui-size-control']).toBe('52px');
		expect(computer['--ui-size-control']).toBe('44px');
		expect(phone['--ui-size-edge-thin']).toBe('1.5px');
		expect(phone['--ui-space-1']).toBe('4px');
		expect(phone['--ui-space-7']).toBe('32px');
		expect(phone['--ui-text-title']).toBe(`700 26px/1.15 ${phone['--ui-font']}`);
		expect(computer['--ui-text-title']).toBe(`700 28px/1.15 ${phone['--ui-font']}`);
		expect(phone['--ui-text-field']).toBe(`400 17px ${phone['--ui-font']}`);
		for (const name of Object.keys(RADIUS))
			expect(phone).toHaveProperty([`--ui-radius-${kebab(name)}`]);
		for (const name of Object.keys(SIZE))
			expect(computer).toHaveProperty([`--ui-size-${kebab(name)}`]);
	});

	it('makes the plaza’s column a share of the page’s width, between its narrowest and widest', () => {
		const { narrow, wide, share } = SIZE.plazaColumn;
		// The page's width as the interface lays it out, which a big screen's zoom draws bigger.
		expect(computer['--ui-size-plaza-column']).toBe(
			`clamp(${narrow}px, calc(${share * 100}vw / var(--ui-scale)), ${wide}px)`,
		);
		expect(phone['--ui-size-plaza-column']).toBe(computer['--ui-size-plaza-column']);
		// 300 px on a Discord window's 1000 px, and 360 from 1200 px, as on a 1280×720 screen.
		expect(narrow / share).toBeCloseTo(1000);
		expect(wide / share).toBeCloseTo(1200);
	});

	it('writes no type under 12 px', () => {
		for (const { size } of Object.values(TYPE)) {
			for (const each of typeof size === 'number' ? [size] : [size.phone, size.computer]) {
				expect(each).toBeGreaterThanOrEqual(12);
			}
		}
	});

	it('gives both layouts the same properties', () => {
		expect(Object.keys(computer).sort()).toEqual(Object.keys(phone).sort());
	});
});

describe('applyScale', () => {
	it('writes how big the interface draws on the root alone, and switches it with the page', () => {
		const written = new Map<string, string>();
		const root = {
			style: { setProperty: (name: string, value: string) => written.set(name, value) },
		} as unknown as HTMLElement;
		applyScale(root, 1.5);
		expect(Object.fromEntries(written)).toEqual({ '--ui-scale': '1.5' });
		applyScale(root, 1);
		expect(written.get('--ui-scale')).toBe('1');
	});
});

describe('applyTheme', () => {
	/** A root with no DOM: what its style object and its dataset are given. */
	function fakeRoot() {
		const written = new Map<string, string>();
		const dataset: Record<string, string> = {};
		const root = {
			style: { setProperty: (name: string, value: string) => written.set(name, value) },
			dataset,
		};
		return { root: root as unknown as HTMLElement, written, dataset };
	}

	it('writes every property on the root, and its layout', () => {
		const { root, written, dataset } = fakeRoot();
		applyTheme(root, 'phone');
		expect(Object.fromEntries(written)).toEqual(themeProperties('phone'));
		expect(dataset['layout']).toBe('phone');
	});

	it('switches a layout’s own values with the layout', () => {
		const { root, written, dataset } = fakeRoot();
		applyTheme(root, 'phone');
		applyTheme(root, 'computer');
		expect(written.get('--ui-radius-card')).toBe('14px');
		expect(dataset['layout']).toBe('computer');
	});
});
