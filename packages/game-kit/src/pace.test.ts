import { describe, expect, it } from 'vitest';
import { matchingPace, sameOption } from './pace';

// A game's options, as the room holds them, and its paces, each setting all but one of them.
interface Options {
	readonly rounds: number;
	readonly picks: readonly string[];
	readonly gamer: boolean;
}

const PRESETS = {
	quick: { rounds: 2, picks: ['animal', 'color'] },
	normal: { rounds: 3, picks: ['animal', 'color'] },
	long: { rounds: 3, picks: ['animal', 'color', 'city'] },
} as const;

/** The options the room holds at `pace`, with `change` over them. */
const at = (pace: keyof typeof PRESETS, change: Partial<Options> = {}): Options => ({
	...PRESETS[pace],
	// A list as the room's view reads it: another array, with the same names.
	picks: [...PRESETS[pace].picks],
	gamer: false,
	...change,
});

describe('matchingPace', () => {
	it('finds each pace whose every option the room holds', () => {
		for (const pace of ['quick', 'normal', 'long'] as const)
			expect(matchingPace(PRESETS, at(pace)), pace).toBe(pace);
	});

	it('is none, "Custom", once an option a pace sets differs from every pace', () => {
		expect(matchingPace(PRESETS, at('normal', { rounds: 4 }))).toBeNull();
		expect(matchingPace(PRESETS, at('quick', { picks: ['animal'] }))).toBeNull();
		expect(matchingPace(PRESETS, at('long', { picks: [] }))).toBeNull();
	});

	it('leaves an option no pace sets out', () => {
		for (const pace of ['quick', 'normal', 'long'] as const)
			expect(matchingPace(PRESETS, at(pace, { gamer: true })), pace).toBe(pace);
	});

	it('takes a list by its names and their order', () => {
		expect(matchingPace(PRESETS, at('normal', { picks: ['color', 'animal'] }))).toBeNull();
		expect(matchingPace(PRESETS, at('long', { picks: ['animal', 'city', 'color'] }))).toBeNull();
	});
});

describe('sameOption', () => {
	it('is so for a value equal to the other', () => {
		expect(sameOption(3, 3)).toBe(true);
		expect(sameOption(true, false)).toBe(false);
		expect(sameOption('3', 3)).toBe(false);
	});

	it('is so for a list with the same values in the same order, never another', () => {
		expect(sameOption(['animal', 'color'], ['animal', 'color'])).toBe(true);
		expect(sameOption([], [])).toBe(true);
		expect(sameOption(['color', 'animal'], ['animal', 'color'])).toBe(false);
		expect(sameOption(['animal'], ['animal', 'color'])).toBe(false);
		expect(sameOption(['animal'], 'animal')).toBe(false);
	});
});
