// The image of a result as a phone's story, 1080 × 1920, as the production client lays its card out:
// on the background's gradient, under a glow and a few strips of confetti along the edges, the app's
// logo, the game's name, then in the middle a trophy over the podium's best three, each on their row
// with their medal, avatar, name and points, the first larger and on gold, or, for the night, the
// podium over the award it features, its icon, game, title, winners and line; and at the foot, the
// app's line on a pink pill. A name too long for its line shrinks to fit it, and the middle shrinks
// as a whole rather than overflow. Laid out in the production client's units, 360 × 640, which the
// drawing scales by 3.
import { ICONS } from '@partydita/game-kit/icons';
import { PALETTE } from '@partydita/game-kit/palette';
import type { SharedAward, SharedPlace } from '@partydita/game-kit/share';
import type { ShareCard } from './card';
import type { Drawing, Op } from './paint';
import {
	backdropOf,
	CARD,
	faceOps,
	faded,
	icon,
	line,
	LINE,
	medalOf,
	pillOps,
	wrapLines,
	type Look,
} from './pieces';

/** The story's size in the layout's units, and how many pixels each one is: 1080 × 1920. */
export const STORY = { width: 360, height: 640, scale: 3 } as const;

// The production client's card: its padding and its logo's height.
const PAD = { top: 40, side: 24, bottom: 34 } as const;
const WIDTH = STORY.width - 2 * PAD.side;
const LOGO_HEIGHT = 64;

/** The story of `card`, as it's drawn. */
export function storyOf(card: ShareCard, look: Look): Drawing {
	const { measure } = look;
	const ops: Op[] = backdropOf(STORY.width, STORY.height);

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
	const pill = pillOps(measure, card.line, {
		width: STORY.width,
		bottom: STORY.height - PAD.bottom,
		size: 17,
		pad: 9,
		room: WIDTH,
	});
	ops.push(...pill.ops);

	// The middle, in what's left between them, shrunk as a whole where it's taller.
	const room = pill.top - 18 - top;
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

/** The middle, `WIDTH` wide from its top: the trophy or the award, and the podium. */
function middleOf(card: ShareCard, look: Look): { ops: Op[]; height: number } {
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
	{ faces, measure }: Look,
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

/** The night's award: its icon, game and title, who took it, and its line. */
function awardPanel(
	award: SharedAward,
	top: number,
	{ faces, measure }: Look,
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
