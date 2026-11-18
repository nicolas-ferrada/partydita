// The host's strip of games, page by page from its arrows: which ends have more, and where a page
// takes it, a whole square clear of each end's arrow, never past the strip's ends.
import { describe, expect, it } from 'vitest';
import { clearOfArrows, moreOf, pageTo, type Span, type StripScroll } from './stripPages';

const GAP = 12;
/** Each end's arrow, and the room by it, which the strip keeps at its ends too. */
const INSET = 48;
const OUT = INSET;

/** A strip of squares of `sizes`, `client` wide, and what it shows whole at each scroll. */
function stripOf(sizes: readonly number[], client: number) {
	const squares = sizes.reduce<Span[]>((spans, size) => {
		const start = spans.length === 0 ? OUT : (spans.at(-1)?.end ?? 0) + GAP;
		return [...spans, { start, end: start + size }];
	}, []);
	const width = (squares.at(-1)?.end ?? 0) + OUT;
	const at = (left: number): StripScroll => ({ left, width, client });
	return {
		squares,
		last: width - client,
		at,
		/** The squares that show whole, clear of the arrow at each end with more that way. */
		wholeAt(left: number): number[] {
			const more = moreOf(at(left));
			const from = left + (more.before ? INSET : 0);
			const to = left + client - (more.after ? INSET : 0);
			return squares.flatMap((square, i) => (square.start >= from && square.end <= to ? [i] : []));
		},
	};
}

/** A phone's strip: nine squares of 52 px, the third the pick's 62. */
const PHONE = stripOf([52, 52, 62, 52, 52, 52, 52, 52, 52], 368);
/** A longer one, as more games would make it. */
const LONG = stripOf(
	Array.from({ length: 20 }, (_, i) => (i === 7 ? 62 : 52)),
	368,
);

describe('the strip’s ends', () => {
	it('have nothing more where the strip doesn’t scroll', () => {
		expect(moreOf({ left: 0, width: 300, client: 300 })).toEqual({ before: false, after: false });
	});

	it('have more after the strip’s start, and more before its end', () => {
		expect(moreOf(PHONE.at(0))).toEqual({ before: false, after: true });
		expect(moreOf(PHONE.at(PHONE.last))).toEqual({ before: true, after: false });
		expect(moreOf(PHONE.at(PHONE.last / 2))).toEqual({ before: true, after: true });
	});

	it('count a scroll within a pixel of an end as at it, as a page drawn smaller scrolls', () => {
		expect(moreOf(PHONE.at(0.6))).toEqual({ before: false, after: true });
		expect(moreOf(PHONE.at(PHONE.last - 0.6))).toEqual({ before: true, after: false });
	});
});

describe('a page', () => {
	it('brings the square cut by the arrow it goes toward whole, clear of the arrow at the other end', () => {
		const to = pageTo('after', LONG.at(0), LONG.squares, INSET);
		const cut = LONG.squares.findIndex((square) => square.end > 368 - INSET);
		expect(LONG.squares[cut]?.start).toBe(to + INSET);
		expect(LONG.wholeAt(to)[0]).toBe(cut);
	});

	it('goes back the same way, the square cut by the arrow at the start whole by the end’s', () => {
		const from = pageTo('after', LONG.at(0), LONG.squares, INSET);
		const further = pageTo('after', LONG.at(from), LONG.squares, INSET);
		const to = pageTo('before', LONG.at(further), LONG.squares, INSET);
		const first = LONG.wholeAt(further)[0] ?? 0;
		expect(LONG.wholeAt(to).at(-1)).toBe(first - 1);
	});

	it('moves by most of what shows between the arrows, never more than shows', () => {
		const to = pageTo('after', LONG.at(0), LONG.squares, INSET);
		expect(to).toBeGreaterThan(368 - 2 * INSET - 52 - GAP);
		expect(to).toBeLessThanOrEqual(368 - INSET);
	});

	it('brings the square under the arrow at the end whole, however little is left to scroll', () => {
		// After a page on a phone, the last square ends under the arrow at the end.
		const first = pageTo('after', PHONE.at(0), PHONE.squares, INSET);
		expect(moreOf(PHONE.at(first)).after).toBe(true);
		const last = PHONE.squares.length - 1;
		expect(PHONE.wholeAt(first)).not.toContain(last);
		const second = pageTo('after', PHONE.at(first), PHONE.squares, INSET);
		expect(second).toBe(PHONE.last);
		expect(PHONE.wholeAt(second)).toContain(last);
	});

	it('stops at the strip’s ends', () => {
		expect(pageTo('after', PHONE.at(PHONE.last - 10), PHONE.squares, INSET)).toBe(PHONE.last);
		expect(pageTo('after', PHONE.at(PHONE.last), PHONE.squares, INSET)).toBe(PHONE.last);
		expect(pageTo('before', PHONE.at(10), PHONE.squares, INSET)).toBe(0);
		expect(pageTo('before', PHONE.at(0), PHONE.squares, INSET)).toBe(0);
	});

	it('reaches either end in a few presses, every square shown whole on the way', () => {
		for (const strip of [PHONE, LONG]) {
			for (const way of ['after', 'before'] as const) {
				const seen = new Set<number>();
				let left = way === 'after' ? 0 : strip.last;
				const end = way === 'after' ? strip.last : 0;
				for (let press = 0; press < 10 && left !== end; press += 1) {
					for (const i of strip.wholeAt(left)) seen.add(i);
					left = pageTo(way, strip.at(left), strip.squares, INSET);
				}
				expect(left).toBe(end);
				for (const i of strip.wholeAt(left)) seen.add(i);
				expect(seen.size, way).toBe(strip.squares.length);
			}
		}
	});

	it('still moves where a square is wider than what shows between the arrows', () => {
		const wide: Span[] = [
			{ start: 0, end: 500 },
			{ start: 508, end: 1000 },
		];
		const scroll = { left: 0, width: 1000, client: 300 };
		expect(pageTo('after', scroll, wide, INSET)).toBe(300 - 2 * INSET);
		expect(pageTo('before', { ...scroll, left: 600 }, wide, INSET)).toBe(600 - (300 - 2 * INSET));
	});
});

describe('a square that takes the focus', () => {
	// The pick in the middle of a phone's strip: the squares at both ends show, under the arrows.
	const middle = (PHONE.squares[2]!.start + PHONE.squares[2]!.end - 368) / 2;

	it('stays where it shows clear of both arrows', () => {
		for (const i of PHONE.wholeAt(middle)) {
			expect(clearOfArrows(PHONE.squares[i]!, PHONE.at(middle), INSET)).toBe(middle);
		}
	});

	it('comes clear of the arrow at the start where it shows under it', () => {
		const square = PHONE.squares.find((each) => each.start < middle + INSET && each.end > middle);
		expect(square).toBeDefined();
		const to = clearOfArrows(square!, PHONE.at(middle), INSET);
		expect(square!.start - to).toBe(INSET);
	});

	it('comes clear of the arrow at the end where it shows under it', () => {
		const square = PHONE.squares.find(
			(each) => each.start < middle + 368 && each.end > middle + 368 - INSET,
		);
		expect(square).toBeDefined();
		const to = clearOfArrows(square!, PHONE.at(middle), INSET);
		expect(to + 368 - square!.end).toBe(INSET);
	});

	it('comes clear of the arrows whole from out of sight, either way, within the strip’s ends', () => {
		for (const [i, square] of LONG.squares.entries()) {
			for (const left of [0, LONG.last / 2, LONG.last]) {
				const to = clearOfArrows(square, LONG.at(left), INSET);
				expect(to).toBeGreaterThanOrEqual(0);
				expect(to).toBeLessThanOrEqual(LONG.last);
				expect(LONG.wholeAt(to), `${i} from ${left}`).toContain(i);
			}
		}
	});
});
