import { translator } from '@partydita/core';
import {
	IMPOSTOR_CATEGORIES,
	IMPOSTOR_MIX,
	NEUTRAL_REGION,
	selectImpostor,
	type ImpostorOptions,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	categoryName,
	DISCUSSION_CHOICES,
	LAP_CHOICES,
	PACK_CATEGORIES,
	presetOf,
	presetRounds,
	PRESETS,
	regionName,
	regionPlayed,
	regionsOf,
	ROUND_CHOICES,
	SCALE_CHOICES,
	TURN_CHOICES,
	VOTE_CHOICES,
	withHeld,
} from './impostorChoices';

/** The Impostor's options as a room might hold them, defaults filled in. */
const HELD: ImpostorOptions = {
	category: IMPOSTOR_MIX,
	region: NEUTRAL_REGION,
	rounds: 0,
	laps: 0,
	turnSec: 0,
	discussionSec: 60,
	voteSec: 30,
	timeScale: 1,
	hideWord: 'auto',
	gamer: false,
};

describe('the Impostor’s presets', () => {
	it('are offered quick, normal and long, each with the rounds it plays', () => {
		expect(PRESETS).toEqual(['quick', 'normal', 'long']);
		expect(PRESETS.map(presetRounds)).toEqual([2, 0, 5]);
	});

	it('show as picked by the rounds the room holds, whatever else it holds', () => {
		expect(presetOf({ ...HELD, rounds: 2 })).toBe('quick');
		expect(presetOf({ ...HELD, rounds: 0, category: 'animals' })).toBe('normal');
		expect(presetOf({ ...HELD, rounds: 5 })).toBe('long');
		expect(presetOf({ ...HELD, rounds: 3 })).toBeUndefined();
	});
});

describe('the Impostor’s categories', () => {
	it('each have a name of their own in the app, the mix included', () => {
		const ids = [IMPOSTOR_MIX, ...Object.values(IMPOSTOR_CATEGORIES).flat()];
		for (const id of ids) expect(categoryName(id), id).not.toBe('impostor.category.other');
		expect(new Set(ids.map(categoryName)).size).toBe(ids.length);
	});

	it('name one this app doesn’t know as another category', () => {
		expect(categoryName('volcanoes')).toBe('impostor.category.other');
		expect(categoryName('constructor')).toBe('impostor.category.other');
	});

	it('are listed by pack, as the API groups them', () => {
		expect(PACK_CATEGORIES).toEqual(IMPOSTOR_CATEGORIES);
	});

	it('name each one in the player’s language', () => {
		expect(translator('en')(categoryName('fruits_vegetables'))).toBe('Fruits and vegetables');
		expect(translator('es')(categoryName('fruits_vegetables'))).toBe('Frutas y verduras');
	});
});

describe('the Impostor’s regional words', () => {
	it('are the room’s content language’s, the neutral ones first', () => {
		expect(regionsOf('es')).toEqual([NEUTRAL_REGION, 'AR', 'CL', 'CO', 'MX', 'PE', 'ES']);
		expect(regionsOf('en')).toEqual([NEUTRAL_REGION, 'UK']);
	});

	it('play as the neutral ones in another content language', () => {
		expect(regionPlayed('AR', 'en')).toBe(NEUTRAL_REGION);
		expect(regionPlayed('UK', 'es')).toBe(NEUTRAL_REGION);
		expect(regionPlayed('AR', 'es')).toBe('AR');
		expect(regionPlayed(NEUTRAL_REGION, 'en')).toBe(NEUTRAL_REGION);
	});

	it('keep one this app doesn’t know as the room holds it', () => {
		expect(regionPlayed('VE', 'es')).toBe('VE');
		expect(regionName('VE', 'es')).toBe('impostor.region.other');
	});

	it('name the neutral ones by the room’s content language', () => {
		expect(regionName(NEUTRAL_REGION, 'es')).toBe('impostor.region.neutralEs');
		expect(regionName(NEUTRAL_REGION, 'en')).toBe('impostor.region.neutralEn');
		expect(regionName('MX', 'es')).toBe('impostor.region.mx');
		expect(regionName('constructor', 'es')).toBe('impostor.region.other');
	});
});

describe('the Impostor’s timers and counts', () => {
	it('offer only values the room takes', () => {
		const offered: readonly [keyof ImpostorOptions, readonly number[]][] = [
			['rounds', ROUND_CHOICES],
			['laps', LAP_CHOICES],
			['turnSec', TURN_CHOICES],
			['voteSec', VOTE_CHOICES],
			['discussionSec', DISCUSSION_CHOICES],
			['timeScale', SCALE_CHOICES],
		];
		for (const [key, choices] of offered) {
			for (const value of choices) expect(selectImpostor({ [key]: value }), key).not.toBeNull();
		}
	});

	it('offer auto where the room picks by how many are seated, first', () => {
		expect(ROUND_CHOICES[0]).toBe(0);
		expect(LAP_CHOICES[0]).toBe(0);
		expect(TURN_CHOICES[0]).toBe(0);
		expect(VOTE_CHOICES).not.toContain(0);
	});

	it('reach from the least the room takes to the most', () => {
		expect(ROUND_CHOICES).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
		expect(LAP_CHOICES).toEqual([0, 1, 2, 3]);
		expect(TURN_CHOICES).toEqual([0, 10, 20, 30, 40, 50, 60]);
		expect(VOTE_CHOICES).toEqual([20, 30, 40, 50, 60]);
	});
});

describe('the choices with the value the room holds', () => {
	it('are the same when it’s one of them, or there’s none', () => {
		expect(withHeld(VOTE_CHOICES, 30)).toBe(VOTE_CHOICES);
		expect(withHeld(VOTE_CHOICES, undefined)).toBe(VOTE_CHOICES);
	});

	it('take one between two steps in its order, so that it shows as picked', () => {
		expect(withHeld(VOTE_CHOICES, 45)).toEqual([20, 30, 40, 45, 50, 60]);
		expect(withHeld(TURN_CHOICES, 15)).toEqual([0, 10, 15, 20, 30, 40, 50, 60]);
	});

	it('take a name at the end', () => {
		expect(withHeld([IMPOSTOR_MIX], 'volcanoes')).toEqual([IMPOSTOR_MIX, 'volcanoes']);
	});
});
