// The image of a result as a phone's story, laid out: its size, what it holds and nothing else, the
// trophy over a game's podium and the award under the night's, names that shrink to fit their line,
// a middle that shrinks rather than overflow, the logo or the app's name, and each kind of avatar.
import { translator } from '@partydita/core';
import type { SharedAward, SharedPlace } from '@partydita/game-kit';
import { CROWD } from '@partydita/game-kit/crowdIcon';
import { ICONS } from '@partydita/game-kit/icons';
import { PALETTE } from '@partydita/game-kit/palette';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cardOf, type ShareCard } from './card';
import type { Face } from './faces';
import type { Op, Picture } from './paint';
import { fitSize, wrapLines, type Look, type Measure } from './pieces';
import { STORY } from './sizes';
import { storyOf } from './story';

const t = translator('en');

/** Every character as wide as half its size, a little more in bold: enough to lay words out. */
const measure: Measure = (text, weight, size) =>
	Array.from(text).length * size * (weight >= 700 ? 0.6 : 0.5);

const picture = (width: number, height: number): Picture => ({
	source: { width, height } as unknown as CanvasImageSource,
	width,
	height,
});

const LOGO = picture(724, 192);
const PHOTO = picture(200, 300);

const place = (id: string, name: string, points: number, at: number): SharedPlace => ({
	id,
	name,
	avatar: null,
	points: t('kit.points', { count: points }),
	place: at,
});

const PODIUM = [
	place('ana', 'Ana', 15, 1),
	place('beto', 'Beto', 12, 2),
	place('caro', 'Caro', 6, 3),
];

const FACES: ReadonlyMap<string, Face> = new Map<string, Face>([
	['ana', { kind: 'picture', picture: PHOTO, color: '#FF5DA2' }],
	['beto', { kind: 'preset', paths: ['M1 1L2 2'], color: '#5B3CC4', ink: '#FFFFFF' }],
	['caro', { kind: 'initial', initial: 'C', color: '#FFD166' }],
	[AUDIENCE_SEAT, { kind: 'crowd' }],
]);

const AWARD: SharedAward = {
	icon: ICONS.star,
	teases: true,
	game: 'Rate',
	title: 'Telepath',
	line: '4 exact guesses',
	winners: [
		{ id: 'caro', name: 'Caro', avatar: null },
		{ id: AUDIENCE_SEAT, name: t('scoreboard.audience'), avatar: null },
	],
};

const WORDS = { game: 'Impostor', line: t('shareImage.line'), app: t('app.name') };

const LOOK: Look = { faces: FACES, logo: LOGO, measure };

const gameCard = (podium: readonly SharedPlace[] = PODIUM): ShareCard => cardOf({ podium }, WORDS);

const nightCard = (award: SharedAward = AWARD): ShareCard =>
	cardOf({ podium: PODIUM, award }, { ...WORDS, game: 'Tonight' });

/** What the drawing draws, each where it lands in the layout's units, groups worked out. */
function flat(ops: readonly Op[], x = 0, y = 0, scale = 1): (Op & { readonly at: number })[] {
	return ops.flatMap((op) => {
		if (op.kind === 'group')
			return flat(op.ops, x + op.x * scale, y + op.y * scale, scale * op.scale);
		if (op.kind === 'background') return [{ ...op, at: scale }];
		return [{ ...op, x: x + op.x * scale, y: y + op.y * scale, at: scale }];
	});
}

const textsIn = (card: ShareCard, look: Look = LOOK) =>
	flat(storyOf(card, look).ops).flatMap((op) =>
		op.kind === 'text' ? [{ text: op.text, size: op.size * op.at, x: op.x, y: op.y }] : [],
	);

const said = (card: ShareCard, look?: Look): string[] =>
	textsIn(card, look).map(({ text }) => text);

describe('storyOf', () => {
	it('draws a phone’s story, 1080 × 1920', () => {
		const drawing = storyOf(gameCard(), LOOK);
		expect(drawing.width * drawing.scale).toBe(1080);
		expect(drawing.height * drawing.scale).toBe(1920);
		expect(drawing.width).toBe(STORY.width);
	});

	it('holds the game’s name, the best three’s names, places and points, and its line, and nothing else', () => {
		expect(said(gameCard()).sort()).toEqual(
			[
				'Impostor',
				'Ana',
				t('kit.points', { count: 15 }),
				'2',
				'Beto',
				t('kit.points', { count: 12 }),
				'3',
				'C',
				'Caro',
				t('kit.points', { count: 6 }),
				t('shareImage.line'),
			].sort(),
		);
	});

	it('draws the logo at its top, as tall as the production client’s', () => {
		const logo = flat(storyOf(gameCard(), LOOK).ops).find(
			(op) => op.kind === 'picture' && op.picture === LOGO,
		);
		expect(logo).toMatchObject({ y: 40, height: 64, width: (64 * 724) / 192, round: false });
	});

	it('draws the app’s name where the logo didn’t load', () => {
		expect(said(gameCard(), { ...LOOK, logo: null })).toContain(t('app.name'));
		expect(said(gameCard())).not.toContain(t('app.name'));
	});

	it('stands a trophy over a game’s podium, and the first on gold, in order', () => {
		const ops = flat(storyOf(gameCard(), LOOK).ops);
		const trophies = ops.filter((op) => op.kind === 'icon' && op.paths[0] === ICONS.trophy.d);
		// The big one over the podium, and the first's medal.
		expect(trophies).toHaveLength(2);
		expect(trophies[0]).toMatchObject({ color: PALETTE.yellow });
		const names = textsIn(gameCard()).filter(({ text }) => ['Ana', 'Beto', 'Caro'].includes(text));
		expect(names.map(({ text }) => text)).toEqual(['Ana', 'Beto', 'Caro']);
		expect(names[0]?.size).toBe(22);
		expect(names[1]?.size).toBe(18);
		expect(names[0]!.y).toBeLessThan(names[1]!.y);
		expect(names[1]!.y).toBeLessThan(names[2]!.y);
	});

	it('shrinks a long name to fit its line, and nothing else on it', () => {
		const long = 'W'.repeat(24);
		const texts = textsIn(gameCard([place('ana', long, 15, 1), ...PODIUM.slice(1)]));
		const name = texts.find(({ text }) => text === long);
		expect(name?.size).toBeLessThan(22);
		// Within the row, its medal, avatar and margins left of it.
		expect(measure(long, 900, name?.size ?? 0)).toBeLessThanOrEqual(
			312 - (12 + 34 + 10 + 56 + 10) - 12 + 0.001,
		);
		expect(texts.find(({ text }) => text === 'Beto')?.size).toBe(18);
	});

	it('holds the night’s best three and its award’s game, title, winners and line, under them, with no trophy over them', () => {
		const card = nightCard();
		expect(said(card).sort()).toEqual(
			[
				'Tonight',
				'Ana',
				t('kit.points', { count: 15 }),
				'2',
				'Beto',
				t('kit.points', { count: 12 }),
				'3',
				'C',
				'Caro',
				t('kit.points', { count: 6 }),
				'Rate',
				'Telepath',
				'C',
				'Caro',
				t('scoreboard.audience'),
				'4 exact guesses',
				t('shareImage.line'),
			].sort(),
		);
		const ops = flat(storyOf(card, LOOK).ops);
		const trophies = ops.filter((op) => op.kind === 'icon' && op.paths[0] === ICONS.trophy.d);
		expect(trophies).toHaveLength(1);
		// Its icon, in pink for an award that teases.
		expect(ops.find((op) => op.kind === 'icon' && op.paths[0] === ICONS.star.d)).toMatchObject({
			color: PALETTE.pink,
		});
		const texts = textsIn(card);
		const at = (text: string) => [...texts].reverse().find((each) => each.text === text)?.y ?? 0;
		expect(at('Telepath')).toBeGreaterThan(at(t('kit.points', { count: 6 })));
	});

	it('shrinks the middle as a whole rather than overflow, clear of the line at the foot', () => {
		const crowded: SharedAward = {
			...AWARD,
			winners: [
				{ id: 'ana', name: 'Ana', avatar: null },
				{ id: 'beto', name: 'Beto', avatar: null },
				{ id: 'caro', name: 'Caro', avatar: null },
			],
			line: 'a line long enough to take two lines and then some more words, and more, and more again, that never fit in the two lines the award keeps for it',
		};
		const drawing = storyOf(nightCard(crowded), LOOK);
		const middle = drawing.ops.find((op) => op.kind === 'group');
		expect(middle?.kind === 'group' && middle.scale).toBeLessThan(1);
		const foot = textsIn(nightCard(crowded)).find(({ text }) => text === t('shareImage.line'));
		const lowest = Math.max(
			...textsIn(nightCard(crowded))
				.filter(({ text }) => text !== t('shareImage.line'))
				.map(({ y }) => y),
		);
		expect(lowest).toBeLessThan(foot?.y ?? 0);
		expect(said(nightCard(crowded)).filter((text) => text.endsWith('…'))).toHaveLength(1);
		// A game's three fit as they are.
		const game = storyOf(gameCard(), LOOK).ops.find((op) => op.kind === 'group');
		expect(game?.kind === 'group' && game.scale).toBe(1);
	});

	it('draws each avatar as the app does: a photo cut round, a preset’s strokes, an initial and the audience’s crowd', () => {
		const ops = flat(storyOf(nightCard(), LOOK).ops);
		expect(ops.find((op) => op.kind === 'picture' && op.picture === PHOTO)).toMatchObject({
			round: true,
			width: 56,
			height: 56,
		});
		expect(ops.find((op) => op.kind === 'icon' && op.paths[0] === 'M1 1L2 2')).toMatchObject({
			stroke: 2,
			color: '#FFFFFF',
		});
		expect(ops.find((op) => op.kind === 'icon' && op.paths[0] === CROWD.d)).toMatchObject({
			color: PALETTE.ink,
		});
		expect(ops.some((op) => op.kind === 'circle' && op.fill === PALETTE.sky)).toBe(true);
	});
});

describe('fitSize', () => {
	it('keeps the size where the words fit, and shrinks it to the width where they don’t', () => {
		expect(fitSize(measure, 'Ana', 900, 22, 200)).toBe(22);
		const size = fitSize(measure, 'W'.repeat(30), 900, 22, 200);
		expect(measure('W'.repeat(30), 900, size)).toBeCloseTo(200);
	});
});

describe('wrapLines', () => {
	it('breaks between words, two lines at most, the last cut short where more is left', () => {
		expect(wrapLines(measure, 'four exact guesses', 600, 10, 80, 2)).toEqual([
			'four exact',
			'guesses',
		]);
		expect(wrapLines(measure, 'short', 600, 10, 80, 2)).toEqual(['short']);
		const cut = wrapLines(measure, 'one two three four five six seven eight', 600, 10, 50, 2);
		expect(cut).toHaveLength(2);
		expect(cut[1]?.endsWith('…')).toBe(true);
		expect(measure(cut[1] ?? '', 600, 10)).toBeLessThanOrEqual(50);
	});
});
