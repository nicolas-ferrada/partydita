// The page's own controls at the ends of a game's header row: which header's places the screen puts
// them in, as headers lend them and take them back and the screen wants them there or not, and that
// each header is told whether its own places are used, only of a change, the last to lend them alone.
import type { HeaderPlaces } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { createHeaderEnds } from './headerEnds';

/** A header's places, which the tests only compare. */
const placesOf = (name: string): HeaderPlaces =>
	({ start: { name: `${name} start` }, end: { name: `${name} end` } }) as unknown as HeaderPlaces;

/** A header that lends its places, and what it was told of their use, in order. */
function header(name: string) {
	const places = placesOf(name);
	const told: boolean[] = [];
	return { places, told, used: (on: boolean) => void told.push(on) };
}

describe('the header’s ends', () => {
	it('keeps the controls in the screen’s own row until a header lends its places and the screen wants them there', () => {
		const ends = createHeaderEnds();
		const seen: (HeaderPlaces | null)[] = [];
		ends.places.subscribe((places) => seen.push(places));
		const one = header('one');
		ends.lend(one.places, one.used);
		expect(ends.places.state).toBeNull();
		ends.want(true);
		expect(ends.places.state).toBe(one.places);
		expect(one.told).toEqual([true]);
		ends.want(false);
		expect(ends.places.state).toBeNull();
		expect(one.told).toEqual([true, false]);
		expect(seen).toEqual([null, one.places, null]);
	});

	it('uses a header’s places as it lends them, where the screen wants them there already', () => {
		const ends = createHeaderEnds();
		ends.want(true);
		expect(ends.places.state).toBeNull();
		const one = header('one');
		const takeBack = ends.lend(one.places, one.used);
		expect(ends.places.state).toBe(one.places);
		expect(one.told).toEqual([true]);
		takeBack();
		expect(ends.places.state).toBeNull();
		// Taken back, it's told nothing more: it's going.
		expect(one.told).toEqual([true]);
	});

	it('uses the last header’s places alone, the one before getting them back as it goes', () => {
		const ends = createHeaderEnds();
		ends.want(true);
		const first = header('first');
		const second = header('second');
		const takeFirst = ends.lend(first.places, first.used);
		const takeSecond = ends.lend(second.places, second.used);
		expect(ends.places.state).toBe(second.places);
		expect(first.told).toEqual([true, false]);
		expect(second.told).toEqual([true]);
		takeSecond();
		expect(ends.places.state).toBe(first.places);
		expect(first.told).toEqual([true, false, true]);
		takeFirst();
		expect(ends.places.state).toBeNull();
	});

	it('keeps the last header’s places as one lent before it goes', () => {
		const ends = createHeaderEnds();
		ends.want(true);
		const first = header('first');
		const second = header('second');
		const takeFirst = ends.lend(first.places, first.used);
		ends.lend(second.places, second.used);
		takeFirst();
		expect(ends.places.state).toBe(second.places);
		expect(second.told).toEqual([true]);
	});

	it('takes places back once, however often, and tells a header only of a change', () => {
		const ends = createHeaderEnds();
		const first = header('first');
		const second = header('second');
		ends.lend(first.places, first.used);
		const takeSecond = ends.lend(second.places, second.used);
		ends.want(true);
		ends.want(true);
		takeSecond();
		takeSecond();
		expect(ends.places.state).toBe(first.places);
		expect(first.told).toEqual([true]);
		expect(second.told).toEqual([true]);
	});

	it('lends the same places twice, each taken back alone', () => {
		const ends = createHeaderEnds();
		ends.want(true);
		const one = header('one');
		const takeOnce = ends.lend(one.places, one.used);
		const takeTwice = ends.lend(one.places, one.used);
		takeOnce();
		expect(ends.places.state).toBe(one.places);
		takeTwice();
		expect(ends.places.state).toBeNull();
	});
});
