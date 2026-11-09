import { describe, expect, it } from 'vitest';
import { NOT_ASKING, nextAsk, type HeightAsk } from './heightAsk';

/**
 * A phone whose strip shrinks to its band while the game asks: the game's place is `free` tall
 * without the band and `banded` with it.
 */
interface Phone {
	readonly free: number;
	readonly banded: number;
}

const PORTRAIT_360 = { free: 336, banded: 540 };
const PORTRAIT_390 = { free: 531, banded: 744 };
const TALL = { free: 700, banded: 900 };

/** One moment of the game: in the turns or not, and whether it's the player's own. */
type Moment = { readonly turn: boolean; readonly mine: boolean };
const MINE: Moment = { turn: true, mine: true };
const THEIRS: Moment = { turn: true, mine: false };
const RESULT: Moment = { turn: false, mine: false };

/**
 * The game through `moments`, each held while the place settles: the page measures the place as
 * the band leaves it after each ask, again and again. Each moment's asks in order.
 */
function play(phone: Phone, moments: readonly Moment[], start: HeightAsk = NOT_ASKING) {
	let ask = start;
	return moments.map((moment) => {
		const asks: boolean[] = [];
		for (let settle = 0; settle < 8; settle++) {
			const height = ask.asking ? phone.banded : phone.free;
			ask = nextAsk(ask, { ...moment, height });
			asks.push(ask.asking);
		}
		return asks;
	});
}

/** How many times the ask changed within one moment, whatever the band did to the place. */
const flips = (asks: readonly boolean[]) =>
	asks.filter((on, i) => i > 0 && on !== asks[i - 1]).length;

describe('the ask for the height', () => {
	it('is the player’s turn’s alone on a place that isn’t short without the band', () => {
		const moments = play(TALL, [THEIRS, MINE, THEIRS, RESULT]);
		expect(moments.map((asks) => asks.at(-1))).toEqual([false, true, false, false]);
	});

	it('is every turn’s on a place short without the band, as a small phone’s', () => {
		for (const phone of [PORTRAIT_360, PORTRAIT_390]) {
			const moments = play(phone, [THEIRS, MINE, THEIRS, RESULT, THEIRS]);
			expect(moments.map((asks) => asks.at(-1))).toEqual([true, true, true, false, true]);
		}
	});

	it('never flips back and forth as the band it brings makes the place taller', () => {
		const moments = [THEIRS, MINE, THEIRS, RESULT, MINE, THEIRS, RESULT];
		for (const phone of [PORTRAIT_360, PORTRAIT_390, TALL]) {
			for (const asks of play(phone, moments)) expect(flips(asks)).toBe(0);
		}
	});

	it('keeps asking past the player’s turn while only the banded place has been seen', () => {
		// Shown first on the player's own turn, the band already there: whether the place is short
		// without it is unknown until the word's result, so the next turns keep it.
		const banded = { asking: true, short: undefined };
		const moments = play(TALL, [MINE, THEIRS, THEIRS, RESULT, THEIRS, MINE, THEIRS], banded);
		expect(moments.map((asks) => asks.at(-1))).toEqual([
			true,
			true,
			true,
			false,
			false,
			true,
			false,
		]);
		for (const asks of moments) expect(flips(asks)).toBe(0);
	});

	it('takes a banded place that’s still short as short without the band too', () => {
		const ask = nextAsk({ asking: true, short: undefined }, { ...THEIRS, height: 540 });
		expect(ask).toEqual({ asking: true, short: true });
	});

	it('learns nothing from a place not laid out yet, or hidden', () => {
		for (const height of [undefined, 0]) {
			expect(nextAsk(NOT_ASKING, { ...THEIRS, height })).toEqual(NOT_ASKING);
		}
	});

	it('lets go outside the turns, whatever it knows', () => {
		expect(nextAsk({ asking: true, short: true }, { ...RESULT, height: 540 }).asking).toBe(false);
	});
});
