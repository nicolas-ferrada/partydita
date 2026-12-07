import {
	TUTTI_FRUTTI_PRESETS,
	TUTTI_FRUTTI_RANGES,
	TUTTI_FRUTTI_WRITE_SECONDS,
	type TuttiFruttiOptions,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { en } from '../texts/en';
import {
	BASTA_CHOICES,
	BASTA_NAMES,
	COUNT_CHOICES,
	LETTER_CHOICES,
	LETTER_NAMES,
	MODE_CHOICES,
	MODE_NAMES,
	paceOf,
	ROUND_CHOICES,
	SCALE_CHOICES,
	SCALE_NAMES,
	WRITE_CHOICES,
} from './choices';

const at = (pace: keyof typeof TUTTI_FRUTTI_PRESETS, gamer = false): TuttiFruttiOptions => ({
	...TUTTI_FRUTTI_PRESETS[pace],
	gamer,
});

describe('paceOf', () => {
	it('finds the pace every option the room holds matches, whatever the gamer categories', () => {
		for (const pace of ['quick', 'normal', 'long'] as const) {
			expect(paceOf(at(pace)), pace).toBe(pace);
			expect(paceOf(at(pace, true)), pace).toBe(pace);
		}
	});

	it('says "Custom" once any option a pace sets differs from every pace', () => {
		const changes: Partial<TuttiFruttiOptions>[] = [
			{ rounds: 4 },
			{ categoryMode: 'classic' },
			{ categoryCount: 7 },
			{ chosen: ['animal'] },
			{ custom: ['Pizza toppings'] },
			{ changeEachRound: false },
			{ letters: 'easy' },
			{ customLetters: 'ABCDE' },
			{ writeSec: 120 },
			{ bastaMode: 'off' },
			{ responsibleBasta: false },
			{ bonus: false },
			{ timeScale: 2 },
		];
		for (const change of changes) {
			expect(paceOf({ ...at('normal'), ...change }), JSON.stringify(change)).toBeNull();
		}
	});
});

describe('the choices', () => {
	it('offers each count within the range the room takes', () => {
		const { rounds, categoryCount } = TUTTI_FRUTTI_RANGES;
		expect(ROUND_CHOICES[0]).toBe(rounds.min);
		expect(ROUND_CHOICES.at(-1)).toBe(rounds.max);
		expect(ROUND_CHOICES).toHaveLength(rounds.max - rounds.min + 1);
		expect(COUNT_CHOICES[0]).toBe(categoryCount.min);
		expect(COUNT_CHOICES.at(-1)).toBe(categoryCount.max);
		expect(COUNT_CHOICES).toHaveLength(categoryCount.max - categoryCount.min + 1);
		expect(WRITE_CHOICES).toEqual(TUTTI_FRUTTI_WRITE_SECONDS);
	});

	it('offers the letters the production client does, never the host’s own', () => {
		expect(LETTER_CHOICES).toEqual(['classic', 'easy', 'all']);
	});

	it('names every choice by one of the game’s texts', () => {
		const named = [
			...MODE_CHOICES.map((mode) => MODE_NAMES[mode]),
			...LETTER_CHOICES.map((letters) => LETTER_NAMES[letters]),
			...BASTA_CHOICES.map((mode) => BASTA_NAMES[mode]),
			...SCALE_CHOICES.map((scale) => SCALE_NAMES[scale]),
		];
		for (const key of named) expect(en[key as keyof typeof en], key).toBeDefined();
	});
});
