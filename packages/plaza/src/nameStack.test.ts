import { describe, expect, it } from 'vitest';
import { NAME_GAP, SHORTEST, stackNames, type NameTag, type Placed } from './nameStack';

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
});
