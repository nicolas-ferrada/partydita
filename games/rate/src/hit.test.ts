import { RATE_GUESS_POINTS, type RatedBut } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { exactOf, hitFor, tableMissed, tableRead } from './hit';

/** Ana's but, whose number is 6, guessed as `guesses`, with what it gave its author. */
const but = (
	guesses: Readonly<Record<string, number>>,
	writer: number,
	points: Readonly<Record<string, number>> = {},
): Pick<RatedBut, 'by' | 'target' | 'guesses' | 'points' | 'writer'> => ({
	by: ANA,
	target: 6,
	guesses,
	points,
	writer,
});

describe('exactOf', () => {
	it('is whoever guessed the but’s number, in the view’s order', () => {
		expect(exactOf(but({ [DANI]: 6, [BETO]: 5, [CARO]: 6 }, 2))).toEqual([DANI, CARO]);
		expect(exactOf(but({ [BETO]: 5 }, 2))).toEqual([]);
		expect(exactOf(but({}, 0))).toEqual([]);
	});

	it('reads the guess against the number, never what the guess scored', () => {
		expect(exactOf(but({ [BETO]: 6, [CARO]: 5 }, 2, { [BETO]: 0, [CARO]: 9 }))).toEqual([BETO]);
	});
});

describe('tableRead', () => {
	it('is the author scoring at least what a guess one away scores, as the API documents it', () => {
		const { oneAway } = RATE_GUESS_POINTS;
		expect(tableRead(but({ [BETO]: 6 }, oneAway))).toBe(true);
		expect(tableRead(but({ [BETO]: 6 }, oneAway + 1))).toBe(true);
		expect(tableRead(but({ [BETO]: 6 }, oneAway - 1))).toBe(false);
		expect(tableRead(but({ [BETO]: 6 }, 0))).toBe(false);
	});
});

describe('tableMissed', () => {
	it('is the author scoring nothing though someone guessed', () => {
		expect(tableMissed(but({ [BETO]: 1 }, 0))).toBe(true);
		expect(tableMissed(but({ [BETO]: 5 }, 1))).toBe(false);
	});

	it('is never where nobody guessed', () => {
		expect(tableMissed(but({}, 0))).toBe(false);
	});
});

describe('hitFor', () => {
	it('is a hit for whoever guessed the number exactly, whatever it scored', () => {
		const revealed = but({ [BETO]: 6, [CARO]: 7, [DANI]: 2 }, 1, { [BETO]: 0, [CARO]: 9 });
		expect(hitFor(revealed, BETO)).toBe(true);
		expect(hitFor(revealed, CARO)).toBe(false);
		expect(hitFor(revealed, DANI)).toBe(false);
	});

	it('is a hit for the author where the table read them, and not where it didn’t', () => {
		const { oneAway } = RATE_GUESS_POINTS;
		expect(hitFor(but({ [BETO]: 5 }, oneAway), ANA)).toBe(true);
		expect(hitFor(but({ [BETO]: 4 }, oneAway - 1), ANA)).toBe(false);
	});

	it('is no hit for one who neither guessed nor wrote it', () => {
		expect(hitFor(but({ [BETO]: 6 }, 3), 'p-zoe')).toBe(false);
	});
});
