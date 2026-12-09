// The postcard of the night, laid out: its size, what it holds and nothing else, the logo or the
// app's name at its head, who won the night over the podium, the podium second, first and third on their steps, everyone else in one
// row or two, every award two to a row, a middle that shrinks for a big night and grows for a small
// one, always within the postcard, and no confetti across its head.
import { translator } from '@partydita/core';
import { ICONS } from '@partydita/game-kit/icons';
import { PALETTE } from '@partydita/game-kit/palette';
import type { SharedAward, SharedPerson } from '@partydita/game-kit/share';
import { describe, expect, it } from 'vitest';
import type { Face } from './faces';
import { nightCardOf, type NightCard } from './nightCard';
import type { Op, Picture } from './paint';
import type { Look, Measure } from './pieces';
import { postcardOf } from './postcard';
import { POSTCARD } from './sizes';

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
const PORTRAIT = picture(256, 256);

const peopleOf = (names: readonly string[]): SharedPerson[] =>
	names.map((name) => ({ id: `p-${name.toLowerCase()}`, name, avatar: null }));

const TWELVE = peopleOf([
	'Ana',
	'Beto',
	'Caro',
	'Dani',
	'Eli',
	'Fran',
	'Gabi',
	'Hugo',
	'Isa',
	'Juan',
	'Kati',
	'Lalo',
]);
const [ANA, BETO, CARO, DANI] = TWELVE as [SharedPerson, SharedPerson, SharedPerson, SharedPerson];

/** Each one's 3D character's portrait, as the page rendered it. */
const LOOK: Look = {
	faces: new Map<string, Face>(
		TWELVE.map(({ id }) => [id, { kind: 'picture', picture: PORTRAIT, color: PALETTE.pink }]),
	),
	logo: LOGO,
	measure,
};

const award = (title: string, winners: readonly SharedPerson[], teases = false): SharedAward => ({
	icon: teases ? ICONS.close : ICONS.star,
	teases,
	game: 'Rate',
	title,
	line: 'What the award says of them',
	winners,
});

const TEN_AWARDS = Array.from({ length: 10 }, (_, i) =>
	award(`Award ${i + 1}`, [TWELVE[i] ?? ANA], i % 3 === 0),
);

const SINCE = new Date(2026, 10, 14, 21).getTime();

/** The card of a night of `group` with `awards`, its best three the first three, or `podium` of them. */
function cardOf(
	group: readonly SharedPerson[],
	awards: readonly SharedAward[],
	podium = Math.min(3, group.length),
	champion?: string,
): NightCard {
	return nightCardOf(
		{
			title: 'Game night',
			since: SINCE,
			group,
			awards,
			...(champion === undefined ? {} : { champion }),
		},
		group.slice(0, podium).map((person, i) => ({
			...person,
			points: t('kit.points', { count: 30 - i * 5 }),
			place: i + 1,
		})),
		{ locale: 'en', line: t('shareImage.line'), app: t('app.name') },
	);
}

/** What the drawing draws, each where it lands in the postcard's units, groups worked out. */
function flat(ops: readonly Op[], x = 0, y = 0, scale = 1): (Op & { readonly at: number })[] {
	return ops.flatMap((op) => {
		if (op.kind === 'group')
			return flat(op.ops, x + op.x * scale, y + op.y * scale, scale * op.scale);
		if (op.kind === 'background') return [{ ...op, at: scale }];
		return [{ ...op, x: x + op.x * scale, y: y + op.y * scale, at: scale }];
	});
}

const textsIn = (card: NightCard, look: Look = LOOK) =>
	flat(postcardOf(card, look).ops).flatMap((op) =>
		op.kind === 'text' ? [{ text: op.text, size: op.size * op.at, x: op.x, y: op.y }] : [],
	);

const said = (card: NightCard, look?: Look): string[] =>
	textsIn(card, look).map(({ text }) => text);

const at = (card: NightCard, text: string) => textsIn(card).find((each) => each.text === text);

const middleOf = (card: NightCard) => {
	const group = postcardOf(card, LOOK).ops.find((op) => op.kind === 'group');
	return group?.kind === 'group' ? group : undefined;
};

/** The box everything but the sky takes, in the postcard's units. */
function boxOf(card: NightCard) {
	const ops = flat(postcardOf(card, LOOK).ops).filter(
		(op) => op.kind === 'rect' || op.kind === 'picture' || op.kind === 'icon',
	);
	const placed = ops.filter((op) => op.kind !== 'rect' || op.angle === undefined);
	const lefts = placed.map((op) => op.x);
	const rights = placed.map((op) =>
		op.kind === 'icon' ? op.x + op.size * op.at : op.x + op.width * op.at,
	);
	return { left: Math.min(...lefts), right: Math.max(...rights) };
}

describe('postcardOf', () => {
	it('draws a 4:5 postcard, 1080 × 1350', () => {
		const drawing = postcardOf(cardOf(TWELVE.slice(0, 3), []), LOOK);
		expect(drawing.width * drawing.scale).toBe(1080);
		expect(drawing.height * drawing.scale).toBe(1350);
		expect(drawing.width).toBe(POSTCARD.width);
	});

	it('holds its title and date, the podium, every award and who took it, and its line, and nothing else', () => {
		const card = cardOf(
			[ANA, BETO, CARO, DANI],
			[award('Mind Reader', [CARO]), award('Kamikaze', [BETO, DANI], true)],
		);
		expect(said(card).sort()).toEqual(
			[
				'Game night',
				'November 14, 2026',
				'Ana',
				t('kit.points', { count: 30 }),
				'1',
				'Beto',
				t('kit.points', { count: 25 }),
				'2',
				'Caro',
				t('kit.points', { count: 20 }),
				'3',
				'Dani',
				'Mind Reader',
				'Caro',
				'Kamikaze',
				'Beto, Dani',
				t('shareImage.line'),
			].sort(),
		);
	});

	it('says who won the night over the podium, in gold, and nothing of it where nobody did', () => {
		const card = cardOf([ANA, BETO, CARO], [], 3, 'Ana won the night!');
		const champion = at(card, 'Ana won the night!');
		expect(champion).toBeDefined();
		expect(champion!.y).toBeLessThan(at(card, 'Ana')!.y);
		const op = flat(postcardOf(card, LOOK).ops).find(
			(each) => each.kind === 'text' && each.text === 'Ana won the night!',
		);
		expect(op?.kind === 'text' && op.color).toBe(PALETTE.yellow);
		expect(said(cardOf([ANA, BETO, CARO], []))).not.toContain('Ana won the night!');
		// A big night's still fits, with its champion.
		const big = cardOf(TWELVE, TEN_AWARDS, 3, 'Ana, Beto and Caro won the night!');
		const middle = middleOf(big);
		expect(middle).toBeDefined();
		expect(said(big)).toContain('Ana, Beto and Caro won the night!');
	});

	it('draws everyone who played: the podium’s faces, and everyone else’s', () => {
		const ops = flat(postcardOf(cardOf(TWELVE, TEN_AWARDS), LOOK).ops);
		const faces = ops.filter((op) => op.kind === 'picture' && op.picture === PORTRAIT);
		expect(faces).toHaveLength(12);
		for (const { name } of TWELVE) expect(said(cardOf(TWELVE, TEN_AWARDS))).toContain(name);
	});

	it('draws the logo at its top left, and the app’s name where it didn’t load', () => {
		const card = cardOf([ANA, BETO], []);
		const logo = flat(postcardOf(card, LOOK).ops).find(
			(op) => op.kind === 'picture' && op.picture === LOGO,
		);
		expect(logo).toMatchObject({ x: 18, height: 28, width: (28 * 724) / 192, round: false });
		expect(said(card, { ...LOOK, logo: null })).toContain(t('app.name'));
		expect(said(card)).not.toContain(t('app.name'));
		// The title and the date at its right, the title over the date.
		const title = at(card, 'Game night');
		const date = at(card, 'November 14, 2026');
		expect(title?.x).toBe(342);
		expect(title!.y).toBeLessThan(date!.y);
	});

	it('stands the podium second, first and third, the first on the highest step, in gold', () => {
		const card = cardOf([ANA, BETO, CARO], []);
		const [first, second, third] = ['Ana', 'Beto', 'Caro'].map((name) => at(card, name)!);
		expect(second!.x).toBeLessThan(first!.x);
		expect(first!.x).toBeLessThan(third!.x);
		expect(first!.y).toBeLessThan(second!.y);
		expect(second!.y).toBeLessThan(third!.y);
		const steps = flat(postcardOf(card, LOOK).ops).filter(
			(op) => op.kind === 'rect' && op.radius > 0 && op.angle === undefined,
		);
		expect(steps.map((op) => op.kind === 'rect' && op.fill)).toEqual(
			expect.arrayContaining([PALETTE.yellow, PALETTE.lilac, PALETTE.orange]),
		);
		expect(at(card, t('kit.points', { count: 30 }))).toBeDefined();
	});

	it('stands only those who scored, in the middle', () => {
		const card = cardOf([ANA, BETO, CARO], [], 1);
		expect(at(card, 'Ana')?.x).toBeCloseTo(180);
		expect(said(card)).not.toContain('2');
	});

	it('draws everyone else in one row, and in two where one would leave each too little room', () => {
		const nine = cardOf(TWELVE, TEN_AWARDS);
		const row = TWELVE.slice(3).map(({ name }) => at(nine, name)!.y);
		expect(new Set(row).size).toBe(1);
		const twelve = cardOf(TWELVE, TEN_AWARDS, 0);
		const rows = new Set(TWELVE.map(({ name }) => Math.round(at(twelve, name)!.y)));
		expect(rows.size).toBe(2);
	});

	it('cuts a name too long for its place short, and shrinks one on the podium to fit', () => {
		const long = 'W'.repeat(30);
		const group = [{ ...ANA, name: long }, BETO, CARO, { ...DANI, name: long }];
		const texts = textsIn(cardOf(group, []));
		expect(texts.some(({ text }) => text.startsWith('WW') && text.endsWith('…'))).toBe(true);
		const onPodium = texts.find(({ text }) => text === long);
		expect(onPodium?.size).toBeLessThan(12 * 1.3);
	});

	it('lays the awards two to a row, the last alone in the middle, its icon pink where it teases', () => {
		const card = cardOf(
			[ANA, BETO, CARO],
			[award('One', [ANA]), award('Two', [BETO], true), award('Three', [CARO])],
		);
		const [one, two, three] = ['One', 'Two', 'Three'].map((title) => at(card, title)!);
		expect(one!.y).toBeCloseTo(two!.y);
		expect(three!.y).toBeGreaterThan(one!.y);
		expect(one!.x).toBeLessThan(three!.x);
		expect(three!.x).toBeLessThan(two!.x);
		const icons = flat(postcardOf(card, LOOK).ops).filter((op) => op.kind === 'icon');
		expect(icons.find((op) => op.paths[0] === ICONS.close.d)).toMatchObject({
			color: PALETTE.pink,
		});
		expect(icons.find((op) => op.paths[0] === ICONS.star.d)).toMatchObject({
			color: PALETTE.yellow,
		});
	});

	it('shrinks a big night’s middle to fit between its head and its line, within the postcard', () => {
		const card = cardOf(TWELVE, TEN_AWARDS);
		const middle = middleOf(card);
		expect(middle?.scale).toBeLessThanOrEqual(1);
		const foot = at(card, t('shareImage.line'))!;
		const date = at(card, 'November 14, 2026')!;
		for (const { text, y } of textsIn(card)) {
			if (text === t('shareImage.line') || text === 'Game night' || text === 'November 14, 2026')
				continue;
			expect(y, text).toBeGreaterThan(date.y);
			expect(y, text).toBeLessThan(foot.y);
		}
		const { left, right } = boxOf(card);
		expect(left).toBeGreaterThanOrEqual(18);
		expect(right).toBeLessThanOrEqual(342 + 0.001);
	});

	it('grows a small night’s middle, as wide as a big one’s and no wider', () => {
		const card = cardOf([ANA, BETO, CARO], [award('Mind Reader', [CARO])]);
		const middle = middleOf(card);
		expect(middle?.scale).toBeGreaterThan(1);
		expect(middle?.scale).toBeLessThanOrEqual(1.3);
		const { left, right } = boxOf(card);
		expect(left).toBeGreaterThanOrEqual(18 - 0.001);
		expect(right).toBeLessThanOrEqual(342 + 0.001);
	});

	it('throws no confetti across its head', () => {
		const strips = flat(postcardOf(cardOf([ANA, BETO], []), LOOK).ops).filter(
			(op) => op.kind === 'rect' && op.angle !== undefined,
		);
		expect(strips.length).toBeGreaterThan(0);
		const date = at(cardOf([ANA, BETO], []), 'November 14, 2026')!;
		for (const strip of strips) {
			if (strip.kind === 'rect') expect(strip.y + strip.height / 2).toBeGreaterThan(date.y);
		}
	});
});
