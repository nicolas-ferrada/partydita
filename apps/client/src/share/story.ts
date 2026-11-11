// The image of a result as a phone's story, 1080 × 1920, as the production client lays its card out:
// on the background's gradient, under a glow and a few strips of confetti along the edges, the app's
// logo, the game's name, then in the middle a trophy over the podium's best three, each on their row
// with their medal, avatar, name and points, the first larger and on gold, or, for the night, the
// podium over the award it features, its icon, game, title, winners and line; and at the foot, the
// app's line on a pink pill. A name too long for its line shrinks to fit it, and the middle shrinks
// as a whole rather than overflow. Laid out in the production client's units, 360 × 640, which the
// drawing scales by 3.
import { CROWD } from '@partydita/game-kit/crowdIcon';
import { ICONS } from '@partydita/game-kit/icons';
import { PALETTE } from '@partydita/game-kit/palette';
import type { SharedAward, SharedPlace } from '@partydita/game-kit/share';
import type { ShareCard } from './card';
import type { Face } from './faces';
import type { Drawing, Op, Picture } from './paint';

/** The story's size in the layout's units, and how many pixels each one is: 1080 × 1920. */
export const STORY = { width: 360, height: 640, scale: 3 } as const;

/** The width a text takes, in the layout's units, at `weight` and `size`. */
export type Measure = (text: string, weight: number, size: number) => number;

/** What the story draws besides the card: the avatars' faces, by id, the logo, and the type's widths. */
export interface StoryLook {
	readonly faces: ReadonlyMap<string, Face>;
	/** The app's logo, or null where it didn't load: the app's name stands in its place. */
	readonly logo: Picture | null;
	readonly measure: Measure;
}

// The production client's card: its padding, its logo's height, and how tall a line is for its size.
const PAD = { top: 40, side: 24, bottom: 34 } as const;
const WIDTH = STORY.width - 2 * PAD.side;
const LOGO_HEIGHT = 64;
const LINE = 1.2;

const WHITE = '#FFFFFF';
// The second's medal, which the palette has none for, as the production client's.
const SILVER = '#E3E8EE';

/** `hex` at `opacity`, in the comma syntax every canvas reads. */
function faded(hex: string, opacity: number): string {
	const value = Number.parseInt(hex.slice(1), 16);
	return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${opacity})`;
}

// A row's own background, and the award's.
const CARD = faded(WHITE, 0.1);

// The confetti along the edges, as the production client's, always the same: its middle as shares
// of the card, its length, its angle in degrees, and its color.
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
		const last = lines.at(-1);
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

/** The story of `card`, as it's drawn. */
export function storyOf(card: ShareCard, look: StoryLook): Drawing {
	const { measure } = look;
	const ops: Op[] = [
		{ kind: 'background', fill: { top: PALETTE.top, bottom: PALETTE.bottom } },
		{
			kind: 'glow',
			x: STORY.width / 2,
			y: STORY.height * 0.16,
			radius: STORY.width * 0.75,
			inner: faded(PALETTE.pink, 0.28),
			outer: faded(PALETTE.pink, 0),
		},
		...STRIPS.map(([x, y, length, angle, color]): Op => ({
			kind: 'rect',
			x: x * STORY.width - 3.5,
			y: y * STORY.height - length / 2,
			width: 7,
			height: length,
			radius: 2,
			fill: faded(color, 0.85),
			angle,
		})),
	];

	// The logo, or the app's name in its place.
	let top = PAD.top;
	if (look.logo) {
		const width = (LOGO_HEIGHT * look.logo.width) / look.logo.height;
		ops.push({
			kind: 'picture',
			picture: look.logo,
			x: (STORY.width - width) / 2,
			y: top,
			width,
			height: LOGO_HEIGHT,
			round: false,
		});
	} else {
		ops.push(
			line(measure, card.app, STORY.width / 2, top + LOGO_HEIGHT / 2, 900, 40, WIDTH, 'center'),
		);
	}
	top += LOGO_HEIGHT + 14;

	// The game's name.
	ops.push(
		line(measure, card.game, STORY.width / 2, top + (28 * LINE) / 2, 900, 28, WIDTH, 'center'),
	);
	top += 28 * LINE + 18;

	// The app's line on its pill, at the foot.
	const lineSize = fitSize(measure, card.line, 800, 17, WIDTH - 36);
	const pillWidth = Math.min(WIDTH, measure(card.line, 800, lineSize) + 36);
	const pillHeight = 9 * 2 + 17 * LINE;
	const pillTop = STORY.height - PAD.bottom - pillHeight;
	ops.push(
		{
			kind: 'rect',
			x: (STORY.width - pillWidth) / 2,
			y: pillTop,
			width: pillWidth,
			height: pillHeight,
			radius: 22,
			fill: PALETTE.pink,
		},
		{
			kind: 'text',
			text: card.line,
			x: STORY.width / 2,
			y: pillTop + pillHeight / 2,
			size: lineSize,
			weight: 800,
			color: WHITE,
			align: 'center',
		},
	);

	// The middle, in what's left between them, shrunk as a whole where it's taller.
	const room = pillTop - 18 - top;
	const middle = middleOf(card, look);
	const scale = Math.min(1, room / middle.height);
	ops.push({
		kind: 'group',
		x: PAD.side + (WIDTH * (1 - scale)) / 2,
		y: top + (room - middle.height * scale) / 2,
		scale,
		ops: middle.ops,
	});

	return { width: STORY.width, height: STORY.height, scale: STORY.scale, ops };
}

/** One line of words that shrinks to fit `width`. */
function line(
	measure: Measure,
	text: string,
	x: number,
	y: number,
	weight: number,
	size: number,
	width: number,
	align: 'left' | 'center',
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

/** The middle, `WIDTH` wide from its top: the trophy or the award, and the podium. */
function middleOf(card: ShareCard, look: StoryLook): { ops: Op[]; height: number } {
	const ops: Op[] = [];
	let y = 0;
	// A game's podium alone: its trophy over it, where the night's award goes under.
	if (card.award === null) {
		const size = 84;
		ops.push(icon(ICONS.trophy, (WIDTH - size) / 2, y, size, PALETTE.yellow));
		y += size + 16;
	}
	card.podium.forEach((place, i) => {
		if (i > 0) y += 8;
		const row = placeRow(place, i === 0, y, look);
		ops.push(...row.ops);
		y += row.height;
	});
	if (card.award !== null) {
		if (card.podium.length > 0) y += 18;
		const panel = awardPanel(card.award, y, look);
		ops.push(...panel.ops);
		y += panel.height;
	}
	return { ops, height: Math.max(y, 1) };
}

/** A place on the podium: its medal, the avatar, the name and the points, the first larger, on gold. */
function placeRow(
	place: SharedPlace,
	first: boolean,
	top: number,
	{ faces, measure }: StoryLook,
): { ops: Op[]; height: number } {
	const medal = first ? 34 : 28;
	const avatar = first ? 56 : 40;
	const pad = first ? 12 : 8;
	const nameSize = first ? 22 : 18;
	const pointsSize = first ? 17 : 14;
	const words = (nameSize + pointsSize) * LINE;
	const height = Math.max(medal, avatar, words) + 2 * pad;
	const middle = top + height / 2;
	const medalX = 12 + medal / 2;
	const avatarX = 12 + medal + 10;
	const textX = avatarX + avatar + 10;
	const textWidth = WIDTH - textX - 12;
	const wordsTop = middle - words / 2;
	const ops: Op[] = [
		{
			kind: 'rect',
			x: 0,
			y: top,
			width: WIDTH,
			height,
			radius: 18,
			fill: first ? faded(PALETTE.yellow, 0.16) : CARD,
			...(first ? { stroke: { color: faded(PALETTE.yellow, 0.7), width: 1.5 } } : {}),
		},
		{ kind: 'circle', x: medalX, y: middle, radius: medal / 2, fill: medalOf(place.place) },
		place.place === 1
			? icon(ICONS.trophy, medalX - medal * 0.31, middle - medal * 0.31, medal * 0.62, PALETTE.ink)
			: {
					kind: 'text',
					text: String(place.place),
					x: medalX,
					y: middle,
					size: medal * 0.5,
					weight: 900,
					color: PALETTE.ink,
					align: 'center',
				},
		...faceOps(faces.get(place.id), avatarX, middle - avatar / 2, avatar),
		line(
			measure,
			place.name,
			textX,
			wordsTop + (nameSize * LINE) / 2,
			900,
			nameSize,
			textWidth,
			'left',
		),
		line(
			measure,
			place.points,
			textX,
			wordsTop + nameSize * LINE + (pointsSize * LINE) / 2,
			800,
			pointsSize,
			textWidth,
			'left',
			first ? PALETTE.yellow : PALETTE.muted,
		),
	];
	return { ops, height };
}

/** The medal's color: gold, silver, and the brand's orange for the third and after. */
function medalOf(place: number): string {
	if (place === 1) return PALETTE.yellow;
	return place === 2 ? SILVER : PALETTE.orange;
}

/** The night's award: its icon, game and title, who took it, and its line. */
function awardPanel(
	award: SharedAward,
	top: number,
	{ faces, measure }: StoryLook,
): { ops: Op[]; height: number } {
	const pad = 14;
	const iconSize = 34;
	const head = Math.max(iconSize, (12 + 20) * LINE);
	const columnX = pad + iconSize + 10;
	const columnWidth = WIDTH - columnX - pad;
	const winnerSize = 30;
	const nameX = pad + winnerSize + 8;
	const lines = wrapLines(measure, award.line, 600, 14, WIDTH - 2 * pad, 2);
	const winners = award.winners.slice(0, 3);
	const height =
		pad + head + 10 + winners.length * (winnerSize + 6) + lines.length * 14 * LINE + pad;
	const headMiddle = top + pad + head / 2;
	const gameY = headMiddle - (20 * LINE) / 2;
	const ops: Op[] = [
		{
			kind: 'rect',
			x: 0,
			y: top,
			width: WIDTH,
			height,
			radius: 18,
			fill: CARD,
			stroke: { color: faded(PALETTE.pink, 0.7), width: 1.5 },
		},
		icon(
			award.icon,
			pad,
			headMiddle - iconSize / 2,
			iconSize,
			award.teases ? PALETTE.pink : PALETTE.yellow,
		),
		line(measure, award.game, columnX, gameY, 700, 12, columnWidth, 'left', PALETTE.muted),
		line(
			measure,
			award.title,
			columnX,
			gameY + (12 * LINE + 20 * LINE) / 2,
			900,
			20,
			columnWidth,
			'left',
		),
	];
	let y = top + pad + head + 10;
	for (const winner of winners) {
		ops.push(
			...faceOps(faces.get(winner.id), pad, y, winnerSize),
			line(measure, winner.name, nameX, y + winnerSize / 2, 800, 17, WIDTH - nameX - pad, 'left'),
		);
		y += winnerSize + 6;
	}
	for (const text of lines) {
		ops.push({
			kind: 'text',
			text,
			x: pad,
			y: y + (14 * LINE) / 2,
			size: 14,
			weight: 600,
			color: PALETTE.muted,
			align: 'left',
		});
		y += 14 * LINE;
	}
	return { ops, height };
}

/** An icon of game-kit's, filled, in a square of `size` from its top left. */
function icon(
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

/** An avatar of `size` from its top left: its face, or a blank disc for none. */
function faceOps(face: Face | undefined, x: number, y: number, size: number): Op[] {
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
