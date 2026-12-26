import { describe, expect, it } from 'vitest';
import type { HeartStrip } from './hearts';
import { CLOSEST_GAP, GAP, stripRows } from './stripRows';

const ids = (count: number): string[] => Array.from({ length: count }, (_, k) => `p-${k}`);

/** A round of the Zapping's strip, with `count` players and its four microgames. */
const tallies = (count: number): HeartStrip => ({
	mode: 'zapping',
	rows: ids(count).map((id) => ({ id, verdicts: [null, null, null, null], you: false })),
});

/** The strip of the last one standing, with `count` players and four hearts each. */
const hearts = (count: number): HeartStrip => ({
	mode: 'last',
	max: 4,
	rows: ids(count).map((id) => ({ id, hearts: 4, out: false, you: false })),
});

describe('stripRows', () => {
	it('keeps a few players in one row, as far apart as they like', () => {
		expect(stripRows(tallies(4), 'below', 343)).toEqual({ lines: 1, gap: GAP });
		expect(stripRows(hearts(6), 'below', 343)).toEqual({ lines: 1, gap: GAP });
	});

	it('brings nine closer to keep them in one row under the square, on the narrowest iPhones too', () => {
		// The place an iPhone SE's page, 375 px wide, gives the game, and an iPhone 15's.
		for (const long of [343, 361]) {
			for (const strip of [tallies(9), hearts(9)]) {
				const { lines, gap } = stripRows(strip, 'below', long);
				expect(lines).toBe(1);
				expect(gap).toBeGreaterThanOrEqual(CLOSEST_GAP);
				expect(gap).toBeLessThan(GAP);
			}
		}
	});

	it('goes to two rows where they would touch', () => {
		expect(stripRows(tallies(12), 'below', 361)).toEqual({ lines: 2, gap: GAP });
		// With the screen's larger text, a page 320 px wide.
		expect(stripRows(tallies(9), 'below', 288)).toEqual({ lines: 2, gap: GAP });
	});

	it('takes two columns past six beside the square, however long it is', () => {
		expect(stripRows(hearts(6), 'beside', 240)).toEqual({ lines: 1, gap: GAP });
		expect(stripRows(hearts(7), 'beside', 626)).toEqual({ lines: 2, gap: GAP });
	});

	it('keeps the pair, and one alone, in one', () => {
		const duo: HeartStrip = { mode: 'duo', max: 5, hearts: 5, players: ids(2) };
		expect(stripRows(duo, 'below', 100)).toEqual({ lines: 1, gap: GAP });
		expect(stripRows(tallies(1), 'below', 20)).toEqual({ lines: 1, gap: GAP });
	});
});
