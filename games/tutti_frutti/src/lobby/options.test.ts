import type { LobbySnapshot } from '@partydita/game-kit';
import {
	selectTuttiFrutti,
	TUTTI_FRUTTI_CLASSIC,
	TUTTI_FRUTTI_PRESETS,
	type TuttiFruttiOptions,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { edited, holds, TUTTI_FRUTTI, tuttiFruttiOptionsOf } from './options';

/** The options as the room holds them at the normal pace, with the gamer categories on. */
const HELD: TuttiFruttiOptions = { ...TUTTI_FRUTTI_PRESETS.normal, gamer: true };

const lobbyOf = (selected: LobbySnapshot['selected']): LobbySnapshot => ({
	selected,
	contentLocale: 'es',
	contentLocales: ['es', 'en'],
	mayStart: false,
	members: [],
	bots: null,
});

describe('tuttiFruttiOptionsOf', () => {
	it('reads the options the room holds for Tutti Frutti', () => {
		expect(tuttiFruttiOptionsOf(lobbyOf({ id: TUTTI_FRUTTI, options: HELD }))).toEqual(HELD);
	});

	it('reads none while the room holds another game, none, or options off the API’s shape', () => {
		expect(tuttiFruttiOptionsOf(lobbyOf({ id: 'impostor', options: HELD }))).toBeUndefined();
		expect(tuttiFruttiOptionsOf(lobbyOf(null))).toBeUndefined();
		const off = { id: TUTTI_FRUTTI, options: { ...HELD, rounds: 'three' } };
		expect(tuttiFruttiOptionsOf(lobbyOf(off))).toBeUndefined();
	});
});

describe('edited', () => {
	it('sends every option of a pace, and keeps the gamer categories as the room holds them', () => {
		const held = { ...HELD, categoryMode: 'chosen', chosen: ['animal'], writeSec: 180 } as const;
		for (const pace of ['quick', 'normal', 'long'] as const) {
			expect(edited(held, { kind: 'pace', pace }), pace).toEqual({
				...TUTTI_FRUTTI_PRESETS[pace],
				gamer: true,
			});
		}
	});

	it('sends a pace alone while the room holds no options of the game, the rest at their defaults', () => {
		expect(edited(undefined, { kind: 'pace', pace: 'long' })).toEqual(TUTTI_FRUTTI_PRESETS.long);
	});

	it('sends any other change over every option the room holds, since one left out takes its default', () => {
		expect(edited(HELD, { kind: 'set', options: { rounds: 7, bonus: false } })).toEqual({
			...HELD,
			rounds: 7,
			bonus: false,
		});
	});

	it('starts picking from the classic categories, so that what it plays is valid at once', () => {
		expect(edited(HELD, { kind: 'mode', mode: 'chosen' })).toEqual({
			...HELD,
			categoryMode: 'chosen',
			chosen: TUTTI_FRUTTI_CLASSIC,
		});
		// Enough picked already: they stay.
		const picked = { ...HELD, chosen: ['animal', 'color', 'city'], custom: ['Pizza toppings'] };
		expect(edited(picked, { kind: 'mode', mode: 'chosen' })).toEqual({
			...picked,
			categoryMode: 'chosen',
		});
		expect(edited(HELD, { kind: 'mode', mode: 'random' })).toEqual({
			...HELD,
			categoryMode: 'random',
		});
	});

	it('picks a category from the deck and drops it, each once', () => {
		const held = { ...HELD, categoryMode: 'chosen', chosen: ['animal', 'color'] } as const;
		expect(edited(held, { kind: 'pick', id: 'city', on: true }).chosen).toEqual([
			'animal',
			'color',
			'city',
		]);
		expect(edited(held, { kind: 'pick', id: 'color', on: true }).chosen).toEqual([
			'animal',
			'color',
		]);
		expect(edited(held, { kind: 'pick', id: 'animal', on: false }).chosen).toEqual(['color']);
		expect(edited(held, { kind: 'pick', id: 'city', on: false }).chosen).toEqual([
			'animal',
			'color',
		]);
	});

	it('adds the host’s own category and takes it out, each once', () => {
		const held = { ...HELD, custom: ['Pizza toppings'] };
		expect(edited(held, { kind: 'add', name: 'Board games' }).custom).toEqual([
			'Pizza toppings',
			'Board games',
		]);
		expect(edited(held, { kind: 'add', name: 'Pizza toppings' }).custom).toEqual([
			'Pizza toppings',
		]);
		expect(edited(held, { kind: 'remove', name: 'Pizza toppings' }).custom).toEqual([]);
	});

	it('builds only what the room takes: a change the room would refuse builds nothing', () => {
		expect(selectTuttiFrutti(edited(HELD, { kind: 'pace', pace: 'quick' }))).not.toBeNull();
		expect(selectTuttiFrutti(edited(HELD, { kind: 'mode', mode: 'chosen' }))).not.toBeNull();
		const twelve = { ...HELD, categoryMode: 'chosen', chosen: TUTTI_FRUTTI_CLASSIC } as const;
		const one = edited(twelve, { kind: 'pick', id: 'city', on: true });
		expect(selectTuttiFrutti(one)).not.toBeNull();
	});
});

describe('holds', () => {
	it('tells a change the room already holds, which goes nowhere', () => {
		expect(holds(HELD, { kind: 'set', options: { rounds: HELD.rounds } })).toBe(true);
		expect(holds(HELD, { kind: 'set', options: { rounds: 9 } })).toBe(false);
		const held = { ...HELD, chosen: ['animal'] };
		expect(holds(held, { kind: 'pick', id: 'animal', on: true })).toBe(true);
		expect(holds(held, { kind: 'pick', id: 'animal', on: false })).toBe(false);
	});

	it('holds nothing while the room holds no options of the game', () => {
		expect(holds(undefined, { kind: 'set', options: { rounds: 3 } })).toBe(false);
	});
});
