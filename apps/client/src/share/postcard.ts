// The postcard of the night, 1080 × 1350, a 4:5 that a phone's story shows whole and a chat shows
// large: on the story's sky, glow and confetti, the app's logo at its top left and, at its right, the
// night's title over its date; then, in the middle, who won the night, in the primary's yellow, over
// the night's podium, second, first and third, each
// one's face over their name and points on a step in the podium's colors with their place on it;
// everyone else who played, each one's face over their name; and every award, two to a row, its icon
// in its look's color beside its title and who took it; and at the foot, the app's line on its pink
// pill. The middle shrinks as a whole for a big night rather than overflow, and grows for a small one,
// laid out narrower to take the same width. Laid out in units of 360 × 450, which the drawing scales
// by 3.
import { PALETTE } from '@partydita/game-kit/palette';
import { stepOf } from '@partydita/game-kit/podium';
import type { SharedAward, SharedPerson, SharedPlace } from '@partydita/game-kit/share';
import type { NightCard } from './nightCard';
import type { Drawing, Op } from './paint';
import {
	backdropOf,
	CARD,
	faceOps,
	fitSize,
	icon,
	line,
	LINE,
	pillOps,
	WHITE,
	wrapLines,
	type Look,
	type Measure,
} from './pieces';
import { POSTCARD } from './sizes';

const PAD = { top: 16, side: 18, bottom: 14 } as const;
const WIDTH = POSTCARD.width - 2 * PAD.side;
const LOGO_HEIGHT = 28;
// The title's and the date's sizes, beside the logo.
const TITLE_SIZE = 17;
const DATE_SIZE = 11;
/** Between the head, the middle's parts and the foot. */
const GAP = 10;
/** The most a small night's middle grows. */
const MOST_GROWN = 1.3;

// The podium's steps, highest first: their height, the face over each, and their color, as a
// computer's podium paints them.
const STEPS = [
	{ height: 30, face: 50, color: PALETTE.yellow },
	{ height: 22, face: 40, color: PALETTE.lilac },
	{ height: 16, face: 40, color: PALETTE.orange },
] as const;
const STEP_RADIUS = 8;
const NAME = 12;
const POINTS = 10;
// Who won the night, over the podium.
const CHAMPION = 18;

/** The postcard of `card`, as it's drawn. */
export function postcardOf(card: NightCard, look: Look): Drawing {
	const { measure } = look;
	const head = Math.max(LOGO_HEIGHT, (TITLE_SIZE + DATE_SIZE) * LINE);
	const ops: Op[] = backdropOf(POSTCARD.width, POSTCARD.height, PAD.top + head);

	// The logo, or the app's name in its place, and the title over the date at its right.
	let logoWidth: number;
	if (look.logo) {
		logoWidth = (LOGO_HEIGHT * look.logo.width) / look.logo.height;
		ops.push({
			kind: 'picture',
			picture: look.logo,
			x: PAD.side,
			y: PAD.top + (head - LOGO_HEIGHT) / 2,
			width: logoWidth,
			height: LOGO_HEIGHT,
			round: false,
		});
	} else {
		const size = fitSize(measure, card.app, 900, 22, WIDTH / 2);
		logoWidth = measure(card.app, 900, size);
		ops.push({
			kind: 'text',
			text: card.app,
			x: PAD.side,
			y: PAD.top + head / 2,
			size,
			weight: 900,
			color: WHITE,
			align: 'left',
		});
	}
	const right = POSTCARD.width - PAD.side;
	const wordsWidth = WIDTH - logoWidth - 12;
	const wordsTop = PAD.top + (head - (TITLE_SIZE + DATE_SIZE) * LINE) / 2;
	ops.push(
		line(
			measure,
			card.title,
			right,
			wordsTop + (TITLE_SIZE * LINE) / 2,
			900,
			TITLE_SIZE,
			wordsWidth,
			'right',
		),
		line(
			measure,
			card.date,
			right,
			wordsTop + TITLE_SIZE * LINE + (DATE_SIZE * LINE) / 2,
			700,
			DATE_SIZE,
			wordsWidth,
			'right',
			PALETTE.muted,
		),
	);
	const top = PAD.top + head + GAP;

	// The app's line on its pill, at the foot.
	const pill = pillOps(measure, card.line, {
		width: POSTCARD.width,
		bottom: POSTCARD.height - PAD.bottom,
		size: 14,
		pad: 7,
		room: WIDTH,
	});
	ops.push(...pill.ops);

	// The middle, in what's left between them: shrunk as a whole where it's taller, and where it's
	// shorter, grown, laid out as much narrower, so that it takes the same width, unless laid out
	// narrower it's taller, as everyone else's row taking two: then as much as it fits.
	const room = pill.top - GAP - top;
	const natural = middleOf(card, look, WIDTH);
	const fits = Math.min(MOST_GROWN, room / natural.height);
	const middle = fits > 1 ? middleOf(card, look, WIDTH / fits) : natural;
	const scale = Math.min(fits, room / middle.height);
	ops.push({
		kind: 'group',
		x: PAD.side + (WIDTH - middle.width * scale) / 2,
		y: top + (room - middle.height * scale) / 2,
		scale,
		ops: middle.ops,
	});

	return { width: POSTCARD.width, height: POSTCARD.height, scale: POSTCARD.scale, ops };
}

/** The middle, `width` wide from its top: who won, the podium, everyone else, and the awards. */
function middleOf(
	card: NightCard,
	look: Look,
	width: number,
): { ops: Op[]; width: number; height: number } {
	const ops: Op[] = [];
	let y = 0;
	const parts = [
		(at: number) => championOps(card.champion, at, width, look.measure),
		(at: number) => podiumOps(card.podium, at, width, look),
		(at: number) => othersOps(card.others, at, width, look),
		(at: number) => awardsOps(card.awards, at, width, look.measure),
	];
	for (const part of parts) {
		const drawn = part(y + (y > 0 ? GAP : 0));
		if (drawn.height === 0) continue;
		ops.push(...drawn.ops);
		y += (y > 0 ? GAP : 0) + drawn.height;
	}
	return { ops, width, height: Math.max(y, 1) };
}

/** Who won the night, on one line in the middle, as big as it fits up to its size. */
function championOps(
	champion: string | undefined,
	top: number,
	width: number,
	measure: Measure,
): { ops: Op[]; height: number } {
	if (champion === undefined) return { ops: [], height: 0 };
	const height = CHAMPION * LINE;
	return {
		ops: [
			line(
				measure,
				champion,
				width / 2,
				top + height / 2,
				900,
				CHAMPION,
				width,
				'center',
				PALETTE.yellow,
			),
		],
		height,
	};
}

/**
 * The podium, laid out as the game's end stands it: second, first and third, as many as there are,
 * side by side in the middle, each one's face over their name and points, on their place's step.
 */
function podiumOps(
	podium: readonly SharedPlace[],
	top: number,
	width: number,
	{ faces, measure }: Look,
): { ops: Op[]; height: number } {
	if (podium.length === 0) return { ops: [], height: 0 };
	const gap = 8;
	const slot = (width - 2 * gap) / 3;
	const order = [1, 0, 2].flatMap((i) => podium[i] ?? []);
	const words = (NAME + POINTS) * LINE;
	const tallest = Math.max(
		...order.map(({ place }) => {
			const step = STEPS[stepOf(place)] ?? STEPS[2];
			return step.face + 3 + words + 3 + step.height;
		}),
	);
	const left = (width - (order.length * slot + (order.length - 1) * gap)) / 2;
	const bottom = top + tallest;
	const ops: Op[] = [];
	order.forEach((place, i) => {
		const step = STEPS[stepOf(place.place)] ?? STEPS[2];
		const x = left + i * (slot + gap);
		const middle = x + slot / 2;
		const stepTop = bottom - step.height;
		const pointsY = stepTop - 3 - (POINTS * LINE) / 2;
		const nameY = pointsY - (POINTS * LINE) / 2 - (NAME * LINE) / 2;
		const faceTop = stepTop - 3 - words - 3 - step.face;
		ops.push(
			// The step, its top's corners round and its foot square, as a podium's.
			{
				kind: 'rect',
				x,
				y: stepTop,
				width: slot,
				height: step.height,
				radius: STEP_RADIUS,
				fill: step.color,
			},
			{
				kind: 'rect',
				x,
				y: stepTop + STEP_RADIUS,
				width: slot,
				height: step.height - STEP_RADIUS,
				radius: 0,
				fill: step.color,
			},
			{
				kind: 'text',
				text: String(place.place),
				x: middle,
				y: stepTop + step.height / 2,
				size: Math.min(15, step.height * 0.7),
				weight: 900,
				color: PALETTE.ink,
				align: 'center',
			},
			...faceOps(faces.get(place.id), middle - step.face / 2, faceTop, step.face),
			line(measure, place.name, middle, nameY, 900, NAME, slot, 'center'),
			line(
				measure,
				place.points,
				middle,
				pointsY,
				800,
				POINTS,
				slot,
				'center',
				place.place === 1 ? PALETTE.yellow : PALETTE.muted,
			),
		);
	});
	return { ops, height: tallest };
}

// Everyone else's faces: their gap, the narrowest and widest each one's place may be, the face in
// it, and the name under it.
const OTHER_GAP = 4;
const OTHER_NARROWEST = 32;
const OTHER_CELL = 48;
const OTHER_FACE = 34;
const OTHER_NAME = 8.5;

/**
 * Everyone else who played, each one's face over their name: in one row, or in two where one would
 * leave each too narrow a place.
 */
function othersOps(
	others: readonly SharedPerson[],
	top: number,
	width: number,
	{ faces, measure }: Look,
): { ops: Op[]; height: number } {
	if (others.length === 0) return { ops: [], height: 0 };
	const placeOf = (columns: number): number => (width - (columns - 1) * OTHER_GAP) / columns;
	const columns =
		placeOf(others.length) >= OTHER_NARROWEST ? others.length : Math.ceil(others.length / 2);
	const cell = Math.min(OTHER_CELL, placeOf(columns));
	const face = Math.min(OTHER_FACE, cell - 2);
	const rowHeight = face + 2 + OTHER_NAME * LINE;
	const ops: Op[] = [];
	const rows = Math.ceil(others.length / columns);
	for (let row = 0; row < rows; row++) {
		const people = others.slice(row * columns, (row + 1) * columns);
		const left = (width - (people.length * cell + (people.length - 1) * OTHER_GAP)) / 2;
		const y = top + row * (rowHeight + OTHER_GAP);
		people.forEach((person, i) => {
			const middle = left + i * (cell + OTHER_GAP) + cell / 2;
			const [name = ''] = wrapLines(measure, person.name, 700, OTHER_NAME, cell, 1);
			ops.push(...faceOps(faces.get(person.id), middle - face / 2, y, face), {
				kind: 'text',
				text: name,
				x: middle,
				y: y + face + 2 + (OTHER_NAME * LINE) / 2,
				size: OTHER_NAME,
				weight: 700,
				color: PALETTE.muted,
				align: 'center',
			});
		});
	}
	return { ops, height: rows * rowHeight + (rows - 1) * OTHER_GAP };
}

// An award's tile: its room inside, its icon, and its title's and its winners' sizes.
const TILE_PAD = 6;
const TILE_GAP = 6;
const AWARD_ICON = 18;
const AWARD_TITLE = 10.5;
const AWARD_WINNERS = 9;

/**
 * Every award, two to a row, the last alone in the middle: its icon, in gold, or pink for one that
 * teases, beside its title over who took it.
 */
function awardsOps(
	awards: readonly SharedAward[],
	top: number,
	width: number,
	measure: Measure,
): { ops: Op[]; height: number } {
	if (awards.length === 0) return { ops: [], height: 0 };
	const tile = (width - TILE_GAP) / 2;
	const words = (AWARD_TITLE + AWARD_WINNERS) * LINE;
	const height = 2 * TILE_PAD + Math.max(AWARD_ICON, words);
	const textX = TILE_PAD + AWARD_ICON + 6;
	const textWidth = tile - textX - TILE_PAD;
	const ops: Op[] = [];
	awards.forEach((award, i) => {
		const row = Math.floor(i / 2);
		const alone = i === awards.length - 1 && i % 2 === 0;
		const x = alone ? (width - tile) / 2 : (i % 2) * (tile + TILE_GAP);
		const y = top + row * (height + TILE_GAP);
		const middle = y + height / 2;
		const [winners = ''] = wrapLines(
			measure,
			award.winners.map(({ name }) => name).join(', '),
			700,
			AWARD_WINNERS,
			textWidth,
			1,
		);
		ops.push(
			{ kind: 'rect', x, y, width: tile, height, radius: 12, fill: CARD },
			icon(
				award.icon,
				x + TILE_PAD,
				middle - AWARD_ICON / 2,
				AWARD_ICON,
				award.teases ? PALETTE.pink : PALETTE.yellow,
			),
			line(
				measure,
				award.title,
				x + textX,
				middle - words / 2 + (AWARD_TITLE * LINE) / 2,
				900,
				AWARD_TITLE,
				textWidth,
				'left',
			),
			{
				kind: 'text',
				text: winners,
				x: x + textX,
				y: middle + words / 2 - (AWARD_WINNERS * LINE) / 2,
				size: AWARD_WINNERS,
				weight: 700,
				color: PALETTE.muted,
				align: 'left',
			},
		);
	});
	const rows = Math.ceil(awards.length / 2);
	return { ops, height: rows * height + (rows - 1) * TILE_GAP };
}
