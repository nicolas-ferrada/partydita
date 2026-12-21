import type { GameSeat } from '@partydita/game-kit';
import type { DoodlePace, DoodleStep } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { drewByPerson, litIn, onScreenAt, stepLength } from './reveal';

const PACE: DoodlePace = { text: 3000, drawing: 3000, hold: 1500 };
const text = (value: string): DoodleStep => ({
	kind: 'text',
	by: 'p-a',
	filled: false,
	text: value,
	link: null,
});
const drawing: DoodleStep = {
	kind: 'drawing',
	by: 'p-b',
	filled: false,
	drawing: '0:1',
	hidden: false,
};

const ALBUM: DoodleStep[] = [
	text('un gato con botas'),
	drawing,
	{
		kind: 'text',
		by: 'p-c',
		filled: false,
		text: 'gato elegante',
		link: { from: [1], to: [0], points: 2 },
	},
	drawing,
];

describe('the reveal', () => {
	it('gives a text its time, and a drawing its replay and its hold', () => {
		expect(stepLength(text('un gato'), PACE)).toBe(3000);
		expect(stepLength(drawing, PACE)).toBe(4500);
	});

	it('shows each step in turn from the one it started at', () => {
		const reveal = { album: 0, from: 0, at: 10_000 };
		expect(onScreenAt(ALBUM, reveal, PACE, 10_000)).toEqual({ step: 0, since: 10_000 });
		expect(onScreenAt(ALBUM, reveal, PACE, 12_999)).toEqual({ step: 0, since: 10_000 });
		expect(onScreenAt(ALBUM, reveal, PACE, 13_000)).toEqual({ step: 1, since: 13_000 });
		expect(onScreenAt(ALBUM, reveal, PACE, 17_500)).toEqual({ step: 2, since: 17_500 });
		expect(onScreenAt(ALBUM, reveal, PACE, 20_500)).toEqual({ step: 3, since: 20_500 });
		// The last step stays.
		expect(onScreenAt(ALBUM, reveal, PACE, 99_000)).toEqual({ step: 3, since: 20_500 });
	});

	it('starts where the host hurried it to', () => {
		const reveal = { album: 0, from: 2, at: 50_000 };
		expect(onScreenAt(ALBUM, reveal, PACE, 50_100)).toEqual({ step: 2, since: 50_000 });
		expect(onScreenAt(ALBUM, reveal, PACE, null)).toEqual({ step: 2, since: 50_000 });
	});

	it('shows a Zapping’s card’s phrase with its drawing, then the description, the last staying', () => {
		const card = ALBUM.slice(0, 3);
		const pace = { ...PACE, hold: 0 };
		const reveal = { album: 0, from: 0, at: 10_000 };
		expect(onScreenAt(card, reveal, pace, 10_000, true)).toEqual({ step: 1, since: 10_000 });
		expect(onScreenAt(card, reveal, pace, 12_999, true)).toEqual({ step: 1, since: 10_000 });
		expect(onScreenAt(card, reveal, pace, 13_000, true)).toEqual({ step: 2, since: 13_000 });
		expect(onScreenAt(card, reveal, pace, 99_000, true)).toEqual({ step: 2, since: 13_000 });
		// Never the phrase alone, even before the clock is known.
		expect(onScreenAt(card, reveal, pace, null, true)).toEqual({ step: 1, since: 10_000 });
		// Hurried to the description.
		const hurried = { album: 0, from: 2, at: 50_000 };
		expect(onScreenAt(card, hurried, pace, 50_100, true)).toEqual({ step: 2, since: 50_000 });
	});

	it('gives the game’s own first step its time, even a phrase nobody wrote', () => {
		const reveal = { album: 0, from: 0, at: 10_000 };
		const gone: DoodleStep[] = [{ ...text('un gato'), by: null }, ...ALBUM.slice(1)];
		expect(onScreenAt(gone, reveal, PACE, 10_000)).toEqual({ step: 0, since: 10_000 });
		expect(onScreenAt(gone, reveal, PACE, null)).toEqual({ step: 0, since: 10_000 });
	});

	it('lights the words a description rescued, once it shows', () => {
		expect(litIn(ALBUM, 1).size).toBe(0);
		const lit = litIn(ALBUM, 2);
		expect([...(lit.get(0) ?? [])]).toEqual([1]);
		expect([...(lit.get(2) ?? [])]).toEqual([0]);
	});
});

describe('who a description’s points went to', () => {
	const seat = (id: string, bot = false): GameSeat => ({
		id,
		name: id,
		avatar: null,
		character: { body: 'pink', accessory: 'none', accent: 'pink' },
		bot,
		away: false,
	});
	const seats = new Map([seat('p-b'), seat('@bot:1', true)].map((each) => [each.id, each]));
	const seatOf = (id: string): GameSeat | undefined => seats.get(id);
	const drawnBy = (by: string | null): DoodleStep => ({ ...drawing, by });

	it('says whoever drew too where a person did, one who left included', () => {
		expect(drewByPerson(drawnBy('p-b'), seatOf)).toBe(true);
		expect(drewByPerson(drawnBy('p-gone'), seatOf)).toBe(true);
	});

	it('says whoever described alone where a bot drew, the room’s or the game’s', () => {
		expect(drewByPerson(drawnBy('@bot:1'), seatOf)).toBe(false);
		expect(drewByPerson(drawnBy(null), seatOf)).toBe(false);
		expect(drewByPerson(undefined, seatOf)).toBe(false);
	});
});
