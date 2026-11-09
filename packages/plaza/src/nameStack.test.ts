import { describe, expect, it } from 'vitest';
import {
	NAME_GAP,
	SHORTEST,
	stackNames,
	type NameSpace,
	type NameTag,
	type Placed,
} from './nameStack';

const HEIGHT = 19;

/**
 * The widths of the names of a room of twelve as the page sets them, the player's own left out, as
 * it shows no name: Ana, the player, Caro, Dani, Eli, Valentina, Federico, Gabriela, Hugo, Inés,
 * Juan Pablo and Karina.
 */
const WIDTHS = [37, 0, 41, 41, 28, 69, 64, 63, 47, 38, 78, 51];

/** Their names hanging over a row of twelve, `apart` pixels apart, in the order seats fill. */
function row(apart: number, from = 100, sag = 0, widths = WIDTHS): NameTag[] {
	// The best framed seats in the middle, then outward, one side and then the other.
	const middleOut = [5, 6, 4, 7, 3, 8, 2, 9, 1, 10, 0, 11];
	return widths.flatMap((width, seat) => {
		const place = middleOut[seat] ?? 0;
		const off = place - 5.5;
		// A row curving toward the camera hangs lower at its ends.
		return width === 0
			? []
			: [{ key: seat, x: from + place * apart, y: 60 + sag * off * off, width }];
	});
}

/** The box each placed name takes on screen, as wide as it shows. */
const boxOf = (_: NameTag, at: Placed) => ({
	left: at.x - at.width / 2,
	right: at.x + at.width / 2,
	top: at.y - HEIGHT,
	bottom: at.y,
});

function expectApart(tags: readonly NameTag[], placed: ReadonlyMap<number, Placed>): void {
	const boxes = tags.map((tag) => {
		const at = placed.get(tag.key);
		if (!at) throw new Error(`${tag.key} wasn't placed`);
		return boxOf(tag, at);
	});
	boxes.forEach((a, i) => {
		for (const b of boxes.slice(i + 1)) {
			const overlap = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
			expect(overlap, `${JSON.stringify(a)} and ${JSON.stringify(b)}`).toBe(false);
		}
	});
}

describe('stackNames', () => {
	it('leaves names that cover nothing where they hang', () => {
		const tags = row(100);
		const placed = stackNames(tags, { left: 0, right: 2000, top: 0, height: HEIGHT });
		for (const tag of tags)
			expect(placed.get(tag.key)).toEqual({
				x: tag.x,
				y: tag.y,
				raised: 0,
				across: 0,
				width: tag.width,
			});
	});

	it.each([
		[22, 0],
		[30, 0],
		[40, 0],
		[22, 0.3],
		[34, 0.5],
	])('places twelve names %i px apart, sagging %f, so that none covers another', (apart, sag) => {
		const tags = row(apart, 30, sag);
		const placed = stackNames(tags, { left: 0, right: 60 + 11 * apart, top: 0, height: HEIGHT });
		expectApart(tags, placed);
	});

	it('keeps each name over the spot it hangs from, and within the space it shows in', () => {
		const tags = row(22, 20);
		const space = { left: 0, right: 270, top: -100, height: HEIGHT };
		const placed = stackNames(tags, space);
		for (const tag of tags) {
			const at = placed.get(tag.key);
			if (!at) throw new Error(`${tag.key} wasn't placed`);
			expect(Math.abs(at.x - tag.x), `${tag.key}`).toBeLessThan(at.width / 2);
			expect(at.x - at.width / 2, `${tag.key}`).toBeGreaterThanOrEqual(space.left);
			expect(at.x + at.width / 2, `${tag.key}`).toBeLessThanOrEqual(space.right);
			expect(at.y, `${tag.key}`).toBeLessThanOrEqual(tag.y);
		}
	});

	it.each([
		['the band of a phone in portrait', 22, 270, 14],
		['a narrower one', 20, 240, 10],
	])(
		'shows every name under the top of %s, the longest cut short where they all fit no other way',
		(_, apart, right, from) => {
			// Names longer than a room's usually are, as tall as three of them leave room for.
			const tags = row(
				apart,
				from,
				0.25,
				WIDTHS.map((w) => (w === 0 ? 0 : w + 12)),
			);
			const space = { left: 0, right, top: 60 - 3 * (HEIGHT + NAME_GAP), height: HEIGHT };
			const placed = stackNames(tags, space);
			expectApart(tags, placed);
			for (const tag of tags) {
				const at = placed.get(tag.key);
				if (!at) throw new Error(`${tag.key} wasn't placed`);
				expect(at.y - HEIGHT, `${tag.key}`).toBeGreaterThanOrEqual(space.top);
				expect(at.width, `${tag.key}`).toBeGreaterThanOrEqual(SHORTEST);
				expect(Math.abs(at.x - tag.x), `${tag.key}`).toBeLessThan(at.width / 2);
			}
			// Those cut short all as long, and no name shorter than that cut.
			const widest = Math.max(...[...placed.values()].map(({ width }) => width));
			for (const tag of tags)
				expect(placed.get(tag.key)?.width, `${tag.key}`).toBe(Math.min(tag.width, widest));
			expect(widest).toBeLessThan(Math.max(...tags.map(({ width }) => width)));
		},
	);

	it('raises a name over one hanging lower before it, as from a nearer seat', () => {
		const near: NameTag = { key: 1, x: 100, y: 80, width: 60 };
		const far: NameTag = { key: 2, x: 110, y: 70, width: 60 };
		const placed = stackNames([near, far], { left: 0, right: 400, top: 0, height: HEIGHT });
		expectApart([near, far], placed);
	});

	it('moves a name across to a gap from the one before it, even where rounding puts it a hair in', () => {
		// Where two seated a band's height apart put the names over them: moved 14 px across, the
		// second fits beside the first, a gap apart, as worked out in floating point.
		const first: NameTag = { key: 8, x: 215.09226103731626, y: 47.29262778342825, width: 40 };
		const second: NameTag = { key: 6, x: 251.8777593946608, y: 43.04211113104769, width: 54 };
		const placed = stackNames([first, second], { left: 0, right: 724, top: 0, height: 16.3 });
		expect(placed.get(6)?.raised).toBe(0);
		expect(placed.get(6)?.width).toBe(54);
		expectApart([first, second], placed);
	});

	it('keeps where each was while it still fits, as those under them sway', () => {
		const tags = row(30);
		const space = { left: 0, right: 600, top: 0, height: HEIGHT };
		let placed = stackNames(tags, space);
		for (let frame = 0; frame < 60; frame++) {
			const swayed = tags.map((tag, i) => ({
				...tag,
				x: tag.x + Math.sin(frame / 5 + i),
				y: tag.y + Math.cos(frame / 7 + i),
			}));
			const next = stackNames(swayed, space, placed);
			for (const tag of tags)
				expect(
					Math.abs((next.get(tag.key)?.raised ?? 0) - (placed.get(tag.key)?.raised ?? 0)),
					`${tag.key} at ${frame}`,
				).toBeLessThan(HEIGHT / 2);
			expectApart(swayed, next);
			placed = next;
		}
	});

	it('lowers a name again once the one under it is gone', () => {
		const a: NameTag = { key: 1, x: 100, y: 60, width: 80 };
		const b: NameTag = { key: 2, x: 110, y: 60, width: 80 };
		const space = { left: 0, right: 400, top: 0, height: HEIGHT };
		const both = stackNames([a, b], space);
		expect(both.get(2)?.raised).toBe(HEIGHT + NAME_GAP);
		expect(stackNames([b], space, both).get(2)?.raised).toBe(0);
	});

	/** Where `tag` shows raised and moved across from its spot, as a placement gives it. */
	const placedAt = (tag: NameTag, raised: number, across: number): Placed => ({
		x: tag.x + across,
		y: tag.y - raised,
		raised,
		across,
		width: tag.width,
	});

	/**
	 * Each of `frames` placed from where the one before was, the first from `was`, none covering
	 * another; and for each key, the most its place moved from its spot from one to the next.
	 */
	function play(
		frames: readonly (readonly NameTag[])[],
		space: NameSpace,
		was: ReadonlyMap<number, Placed> = new Map(),
	): Map<number, number> {
		const most = new Map<number, number>();
		let last = was;
		for (const tags of frames) {
			const next = stackNames(tags, space, last);
			expectApart(tags, next);
			for (const [key, at] of next) {
				const before = last.get(key);
				if (!before) continue;
				const moved = Math.hypot(at.raised - before.raised, at.across - before.across);
				most.set(key, Math.max(most.get(key) ?? 0, moved));
			}
			last = next;
		}
		return most;
	}

	it('keeps the names of those seated where they are as someone sits down beside them', () => {
		// A phone turned sideways: Zoe stood a step behind the seat at the left, her name over her
		// head, higher than those seated, and Caro's raised over it. She sits down, her name coming
		// down and to the left, until a place by Ana's is free for Caro's, but not clearly.
		const space = { left: 0, right: 844, top: 0, height: HEIGHT };
		const ana: NameTag = { key: 1, x: 404, y: 54, width: 37 };
		const caro: NameTag = { key: 2, x: 361, y: 55, width: 41 };
		const dani: NameTag = { key: 3, x: 489, y: 55, width: 41 };
		const zoe = (t: number): NameTag => ({ key: 4, x: 328 - 14 * t, y: 46 + 10 * t, width: 36 });
		const was = new Map([
			[1, placedAt(ana, 0, 9.5)],
			[2, placedAt(caro, 30, 0)],
			[3, placedAt(dani, 0, 0)],
			[4, placedAt(zoe(0), 0, 10)],
		]);
		const frames = Array.from({ length: 31 }, (_, i) => [ana, caro, dani, zoe(i / 30)]);
		const most = play(frames, space, was);
		for (const key of [1, 2, 3, 4]) expect(most.get(key), `${key}`).toBeLessThan(1);
	});

	it('keeps the names of those seated where they are as someone walks by before them', () => {
		const space = { left: 0, right: 390, top: 0, height: HEIGHT };
		const seated: NameTag[] = [
			{ key: 1, x: 170, y: 144, width: 37 },
			{ key: 2, x: 120, y: 145, width: 41 },
			{ key: 3, x: 270, y: 145, width: 41 },
		];
		const frames = Array.from({ length: 71 }, (_, i) => [
			...seated,
			{ key: 4, x: 20 + 5 * i, y: 145, width: 28 },
		]);
		const most = play(frames, space);
		for (const { key } of seated) expect(most.get(key), `${key}`).toBeLessThan(1);
	});

	it('keeps a name in its row as its spot comes nearer one held at the space’s side', () => {
		// Beside a game: Zoe, getting up, past the space's left side, her name held at it, and
		// Caro's moved across to a gap from hers.
		const space = { left: 0, right: 300, top: 0, height: HEIGHT };
		const zoe: NameTag = { key: 4, x: -19, y: 421, width: 36 };
		const caro = (t: number): NameTag => ({ key: 2, x: 47.2 - t, y: 415.6, width: 41 });
		const was = new Map([
			[4, placedAt(zoe, 0, 18 - zoe.x)],
			[2, placedAt(caro(0), 0, 18 + 18 + NAME_GAP + 20.5 - caro(0).x)],
		]);
		const frames = Array.from({ length: 20 }, (_, i) => [zoe, caro(0.05 * (i + 1))]);
		const most = play(frames, space, was);
		expect(most.get(2)).toBeLessThan(0.1);
	});

	it('places the names afresh rather than cut them short where they were', () => {
		// One row's room, and the names where they were when cut short, too near to show whole.
		const space = { left: 0, right: 400, top: 60 - HEIGHT, height: HEIGHT };
		const a: NameTag = { key: 1, x: 100, y: 60, width: 60 };
		const b: NameTag = { key: 2, x: 160, y: 60, width: 60 };
		const was = new Map([
			[1, { ...placedAt(a, 0, 22), width: 30 }],
			[2, { ...placedAt(b, 0, -20), width: 30 }],
		]);
		const placed = stackNames([a, b], space, was);
		expect(placed.get(1)?.width).toBe(60);
		expect(placed.get(2)?.width).toBe(60);
		expectApart([a, b], placed);
	});

	it('cuts the names short no more than placing them afresh would, once the spots spread out again', () => {
		// The band on a phone in portrait with twelve at the table: names HEIGHT tall, their spots 17 px
		// apart, those at the row's ends lower, as it comes round toward the camera.
		const space = { left: 0, right: 270, top: 0, height: HEIGHT };
		const widths = [34, 0, 37, 37, 25, 60, 57, 55, 42, 34, 68, 46];
		const settled = row(17, 41, 0.42, widths).map((tag) => ({ ...tag, y: tag.y + 8 }));
		const afresh = stackNames(settled, space);
		// As wide as the names cut short show: placed afresh, some are, though far from the shortest.
		const cut = settled.flatMap(({ key, width }) => {
			const shown = afresh.get(key)?.width ?? 0;
			return shown < width ? [shown] : [];
		});
		expect(cut.length).toBeGreaterThan(0);
		const cutTo = Math.max(...cut);
		expect(cutTo).toBeGreaterThan(SHORTEST + 10);
		// Their spots squeezed together, as while the camera moves in, then spread to where they settle.
		let placed = new Map<number, Placed>();
		for (let i = 0; i <= 30; i++) {
			const k = 0.8 + (0.2 * i) / 30;
			const tags = settled.map((tag) => ({
				...tag,
				x: 135 + (tag.x - 135) * k,
				y: 100 + (tag.y - 100) * k,
			}));
			placed = stackNames(tags, space, placed);
		}
		// Within the few pixels by which a name moves down only once a place is clearly free.
		for (const { key, width } of settled)
			expect(placed.get(key)?.width ?? 0, `${key}`).toBeGreaterThanOrEqual(
				Math.min(width, cutTo) - 6,
			);
		expectApart(settled, placed);
	});

	it('raises a name with no room under the top only over the names it would cover', () => {
		const space = { left: 0, right: 400, top: 0, height: HEIGHT };
		const tags: NameTag[] = [
			{ key: 1, x: 100, y: 30, width: 60 },
			{ key: 2, x: 110, y: 30, width: 60 },
			{ key: 3, x: 300, y: 25, width: 40 },
		];
		const first = stackNames(tags, space);
		expect(first.get(2)?.raised).toBe(HEIGHT + NAME_GAP);
		expect(stackNames(tags, space, first).get(2)?.raised).toBe(HEIGHT + NAME_GAP);
	});
});
