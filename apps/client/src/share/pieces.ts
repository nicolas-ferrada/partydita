// The pieces every image to share is laid out with, the story's and the postcard's alike: the sky
// behind, with its glow and its confetti along the edges; words that shrink or wrap to fit; game-kit's
// icons; an avatar as the app draws it; a medal's color; and the app's line on its pink pill at the
// foot. Each is a list of what to draw (`Op`), in the layout's units.
import { CROWD } from '@partydita/game-kit/crowdIcon';
import { PALETTE } from '@partydita/game-kit/palette';
import type { Face } from './faces';
import type { Op, Picture } from './paint';

/** The width a text takes, in the layout's units, at `weight` and `size`. */
export type Measure = (text: string, weight: number, size: number) => number;

/** What an image draws besides its card: the avatars' faces, by id, the logo, and the type's widths. */
export interface Look {
	readonly faces: ReadonlyMap<string, Face>;
	/** The app's logo, or null where it didn't load: the app's name stands in its place. */
	readonly logo: Picture | null;
	readonly measure: Measure;
}

/** How tall a line is for its size. */
export const LINE = 1.2;

export const WHITE = '#FFFFFF';
// The second's medal, which the palette has none for, as the production client's.
const SILVER = '#E3E8EE';

/** `hex` at `opacity`, in the comma syntax every canvas reads. */
export function faded(hex: string, opacity: number): string {
	const value = Number.parseInt(hex.slice(1), 16);
	return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${opacity})`;
}

/** A row's own background, an award's, and a missing face's. */
export const CARD = faded(WHITE, 0.1);

// The confetti along the edges, as the production client's, always the same: its middle as shares
// of the image, its length, its angle in degrees, and its color.
const STRIPS: readonly (readonly [number, number, number, number, string])[] = [
	[0.05, 0.04, 22, 30, PALETTE.pink],
	[0.24, 0.025, 16, -40, PALETTE.yellow],
	[0.88, 0.05, 20, -25, PALETTE.mint],
	[0.95, 0.15, 16, 50, PALETTE.sky],
	[0.03, 0.3, 18, 70, PALETTE.lilac],
	[0.97, 0.36, 18, -60, PALETTE.orange],
	[0.02, 0.55, 16, 20, PALETTE.yellow],
	[0.98, 0.6, 20, 35, PALETTE.pink],
	[0.04, 0.78, 20, -30, PALETTE.sky],
	[0.96, 0.82, 16, 65, PALETTE.mint],
	[0.05, 0.97, 18, 45, PALETTE.orange],
	[0.95, 0.975, 20, -50, PALETTE.lilac],
];

/**
 * The sky behind an image `width` × `height`: its gradient, a pink glow near its top, and the
 * confetti, those whose middle is under `clear` alone, so that none crosses a head drawn over it.
 */
export function backdropOf(width: number, height: number, clear = 0): Op[] {
	const strips = STRIPS.filter(([, y]) => y * height > clear);
	return [
		{ kind: 'background', fill: { top: PALETTE.top, bottom: PALETTE.bottom } },
		{
			kind: 'glow',
			x: width / 2,
			y: height * 0.16,
			radius: width * 0.75,
			inner: faded(PALETTE.pink, 0.28),
			outer: faded(PALETTE.pink, 0),
		},
		...strips.map(([x, y, length, angle, color]): Op => ({
			kind: 'rect',
			x: x * width - 3.5,
			y: y * height - length / 2,
			width: 7,
			height: length,
			radius: 2,
			fill: faded(color, 0.85),
			angle,
		})),
	];
}

/** The size `text` takes to fit `width` at most: `size`, or smaller as a long name needs. */
export function fitSize(
	measure: Measure,
	text: string,
	weight: number,
	size: number,
	width: number,
): number {
	const natural = measure(text, weight, size);
	return natural > width && natural > 0 ? (size * width) / natural : size;
}

/** `text` in lines no wider than `width`, `most` of them at most, the last cut short with "…". */
export function wrapLines(
	measure: Measure,
	text: string,
	weight: number,
	size: number,
	width: number,
	most: number,
): string[] {
	const fits = (line: string): boolean => measure(line, weight, size) <= width;
	const lines: string[] = [];
	for (const word of text.split(/\s+/).filter((each) => each !== '')) {
		const last = lines[lines.length - 1];
		if (last !== undefined && fits(`${last} ${word}`)) lines[lines.length - 1] = `${last} ${word}`;
		else lines.push(word);
	}
	const shown = lines.slice(0, most);
	const cut = lines.length > most;
	return shown.map((line, i) => {
		const ends = cut && i === shown.length - 1;
		return fits(line) && !ends ? line : shortened(measure, line, weight, size, width);
	});
}

/** `line` cut short to end in "…" within `width`, by whole characters as a reader sees them. */
function shortened(measure: Measure, line: string, weight: number, size: number, width: number) {
	const characters = Array.from(line);
	while (characters.length > 0) {
		const shown = `${characters.join('').trimEnd()}…`;
		if (measure(shown, weight, size) <= width) return shown;
		characters.pop();
	}
	return '…';
}

/** One line of words that shrinks to fit `width`, `y` its middle. */
export function line(
	measure: Measure,
	text: string,
	x: number,
	y: number,
	weight: number,
	size: number,
	width: number,
	align: 'left' | 'center' | 'right',
	color = WHITE,
): Op {
	return {
		kind: 'text',
		text,
		x,
		y,
		size: fitSize(measure, text, weight, size, width),
		weight,
		color,
		align,
	};
}

/** Where the app's line goes on its pill, and how big. */
export interface Pill {
	/** The image's width, which the pill is centered in. */
	readonly width: number;
	/** The pill's foot. */
	readonly bottom: number;
	/** Its words' size, or smaller to fit `room`. */
	readonly size: number;
	/** The room above and under its words. */
	readonly pad: number;
	/** The widest it may be. */
	readonly room: number;
}

// The room beside the pill's words.
const PILL_SIDE = 18;

/** The app's line on its pink pill, at the foot of an image: what it draws, and the pill's top. */
export function pillOps(
	measure: Measure,
	text: string,
	{ width, bottom, size, pad, room }: Pill,
): { ops: Op[]; top: number } {
	const fitted = fitSize(measure, text, 800, size, room - 2 * PILL_SIDE);
	const pillWidth = Math.min(room, measure(text, 800, fitted) + 2 * PILL_SIDE);
	const pillHeight = 2 * pad + size * LINE;
	const top = bottom - pillHeight;
	return {
		top,
		ops: [
			{
				kind: 'rect',
				x: (width - pillWidth) / 2,
				y: top,
				width: pillWidth,
				height: pillHeight,
				radius: 22,
				fill: PALETTE.pink,
			},
			{
				kind: 'text',
				text,
				x: width / 2,
				y: top + pillHeight / 2,
				size: fitted,
				weight: 800,
				color: WHITE,
				align: 'center',
			},
		],
	};
}

/** An icon of game-kit's, filled, in a square of `size` from its top left. */
export function icon(
	shape: { readonly d: string; readonly viewBox?: string },
	x: number,
	y: number,
	size: number,
	color: string,
): Op {
	return { kind: 'icon', paths: [shape.d], box: boxOf(shape.viewBox), x, y, size, color };
}

/** An icon's own square, from its view box: 24 units from the corner unless it says. */
function boxOf(viewBox: string | undefined): readonly [number, number, number, number] {
	const [left = 0, top = 0, width = 24, height = 24] = (viewBox ?? '0 0 24 24')
		.split(/[\s,]+/)
		.map(Number);
	return [left, top, width, height];
}

/** The medal's color: gold, silver, and the brand's orange for the third and after. */
export function medalOf(place: number): string {
	if (place === 1) return PALETTE.yellow;
	return place === 2 ? SILVER : PALETTE.orange;
}

/** An avatar of `size` from its top left: its face, or a blank disc for none. */
export function faceOps(face: Face | undefined, x: number, y: number, size: number): Op[] {
	const middle = { x: x + size / 2, y: y + size / 2 };
	const disc = (fill: string): Op => ({ kind: 'circle', ...middle, radius: size / 2, fill });
	if (face === undefined) return [disc(CARD)];
	switch (face.kind) {
		case 'picture':
			return [
				disc(face.color),
				{ kind: 'picture', picture: face.picture, x, y, width: size, height: size, round: true },
			];
		case 'initial':
			return [
				disc(face.color),
				{
					kind: 'text',
					text: face.initial,
					...middle,
					size: size / 2,
					weight: 700,
					color: PALETTE.ink,
					align: 'center',
				},
			];
		case 'preset': {
			// As the app draws a preset: its strokes as wide as the circle's middle.
			const inner = size * 0.625;
			return [
				disc(face.color),
				{
					kind: 'icon',
					paths: face.paths,
					box: [0, 0, 24, 24],
					x: middle.x - inner / 2,
					y: middle.y - inner / 2,
					size: inner,
					color: face.ink,
					stroke: 2,
				},
			];
		}
		case 'crowd': {
			const inner = size * 0.6;
			return [
				disc(PALETTE.sky),
				icon(CROWD, middle.x - inner / 2, middle.y - inner / 2, inner, PALETTE.ink),
			];
		}
	}
}
