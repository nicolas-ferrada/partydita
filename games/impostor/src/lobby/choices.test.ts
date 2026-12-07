import {
	IMPOSTOR_AUTO,
	IMPOSTOR_AUTO_ROUNDS,
	IMPOSTOR_CATEGORIES,
	IMPOSTOR_DISCUSSION_SECONDS,
	IMPOSTOR_MIX,
	IMPOSTOR_PRESETS,
	IMPOSTOR_RANGES,
	IMPOSTOR_TIME_SCALES,
	NEUTRAL_REGION,
	selectImpostor,
	type ImpostorOptions,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { en } from '../texts/en';
import { es } from '../texts/es';
import {
	CATEGORY_CHOICES,
	CATEGORY_ORDER,
	categoryName,
	DISCUSSION_CHOICES,
	paceChange,
	paceDefaultsOf,
	paceOf,
	readPaceDefaults,
	regionName,
	regionPlayed,
	regionsOf,
	roundChoices,
	roundsShown,
	SCALE_CHOICES,
	SCALE_NAMES,
	VOTE_CHOICES,
	withHeld,
} from './choices';

/** The Impostor's options as a room might hold them after a pace, defaults filled in. */
const HELD: ImpostorOptions = {
	category: IMPOSTOR_MIX,
	region: 'AR',
	rounds: 0,
	laps: 0,
	turnSec: 0,
	discussionSec: 0,
	voteSec: 30,
	timeScale: 1,
	hideWord: 'auto',
	gamer: true,
};

describe('a pace', () => {
	it('sends its rounds, keeping the words’ region and the gamer categories as the room holds them', () => {
		expect(paceChange('long', HELD)).toEqual({ rounds: 5, region: 'AR', gamer: true });
		expect(paceChange('quick', undefined)).toEqual({ rounds: 2 });
		expect(selectImpostor(paceChange('normal', HELD))).not.toBeNull();
	});

	it('shows as picked by the rounds the room holds, without what the last pace left', () => {
		expect(paceOf(HELD, undefined)).toBe('normal');
		expect(paceOf({ ...HELD, rounds: 5, discussionSec: 90 }, undefined)).toBe('long');
		expect(paceOf({ ...HELD, rounds: 3 }, undefined)).toBeNull();
	});

	it('is "Custom" once an option a pace sets differs from what the last pace left', () => {
		const defaults = paceDefaultsOf(HELD);
		expect(paceOf(HELD, defaults)).toBe('normal');
		expect(paceOf({ ...HELD, rounds: IMPOSTOR_PRESETS.quick.rounds }, defaults)).toBe('quick');
		for (const change of [
			{ discussionSec: 60 },
			{ voteSec: 45 },
			{ timeScale: 1.5 },
			{ category: 'animals' },
		])
			expect(paceOf({ ...HELD, ...change }, defaults), JSON.stringify(change)).toBeNull();
	});

	it('keeps its pace when only the words’ region or the gamer categories change', () => {
		const defaults = paceDefaultsOf(HELD);
		expect(paceOf({ ...HELD, region: NEUTRAL_REGION, gamer: false }, defaults)).toBe('normal');
	});

	it('reads what this device kept, and nothing from what doesn’t read', () => {
		const defaults = paceDefaultsOf(HELD);
		expect(readPaceDefaults(JSON.stringify(defaults))).toEqual(defaults);
		for (const kept of [undefined, '', 'not json', '42', 'null', '{"voteSec":30}'])
			expect(readPaceDefaults(kept), String(kept)).toBeUndefined();
	});
});

describe('the Impostor’s categories', () => {
	it('list every category the API has, once each, after the mix', () => {
		const every = Object.values(IMPOSTOR_CATEGORIES).flat();
		expect([...CATEGORY_ORDER].sort()).toEqual([...every].sort());
		expect(CATEGORY_CHOICES[0]).toBe(IMPOSTOR_MIX);
	});

	it('each have a name of their own in both languages, the mix’s the game’s own', () => {
		for (const id of CATEGORY_CHOICES) {
			expect(categoryName(id), id).toBe(`category.${id}`);
			expect(en[categoryName(id)], id).toBeTruthy();
			expect(es[categoryName(id)], id).toBeTruthy();
		}
	});

	it('name one this app doesn’t know as another category', () => {
		for (const id of ['a_newer_one', 'constructor', 'other']) {
			expect(categoryName(id), id).toBe('category.other');
		}
	});

	it('take game-kit’s names, the production client’s, into the game’s texts', () => {
		expect(en['category.mix']).toBe('Mix (a random one each round)');
		expect(en['category.fruits_vegetables']).toBe('Fruits & vegetables');
		expect(es['category.gaming_gear']).toBe('Consolas y setup gamer');
	});
});

describe('the Impostor’s regional words', () => {
	it('are the room’s content language’s, the neutral ones first', () => {
		expect(regionsOf('es')).toEqual([NEUTRAL_REGION, 'AR', 'CL', 'CO', 'MX', 'PE', 'ES']);
		expect(regionsOf('en')).toEqual([NEUTRAL_REGION, 'UK']);
		expect(regionsOf('pt')).toEqual([NEUTRAL_REGION]);
	});

	it('play as the neutral ones in another content language', () => {
		expect(regionPlayed('UK', 'es')).toBe(NEUTRAL_REGION);
		expect(regionPlayed('AR', 'es')).toBe('AR');
		expect(regionPlayed('AR', 'pt')).toBe(NEUTRAL_REGION);
		expect(regionPlayed('XX', 'es')).toBe('XX');
	});

	it('name the neutral ones by the room’s content language, and others by their country', () => {
		expect(en[regionName(NEUTRAL_REGION, 'es')]).toBe('Neutral');
		expect(en[regionName(NEUTRAL_REGION, 'en')]).toBe('US');
		expect(en[regionName(NEUTRAL_REGION, 'pt')]).toBe('Brazil');
		expect(es[regionName('UK', 'en')]).toBe('Reino Unido');
		expect(regionName('XX', 'es')).toBe('region.other');
	});
});

describe('the Impostor’s advanced options', () => {
	it('offer only values the room takes', () => {
		for (const held of [IMPOSTOR_AUTO, 2, IMPOSTOR_AUTO_ROUNDS.rounds])
			for (const rounds of roundChoices(held))
				expect(selectImpostor({ rounds }), String(rounds)).not.toBeNull();
		for (const discussionSec of DISCUSSION_CHOICES)
			expect(selectImpostor({ discussionSec })).not.toBeNull();
		for (const voteSec of VOTE_CHOICES) expect(selectImpostor({ voteSec })).not.toBeNull();
		for (const timeScale of SCALE_CHOICES) expect(selectImpostor({ timeScale })).not.toBeNull();
	});

	it('step the rounds through each count the room takes', () => {
		const counts = Array.from({ length: IMPOSTOR_RANGES.rounds.max }, (_, i) => i + 1);
		expect(roundChoices(2)).toEqual(counts);
		expect(roundChoices(IMPOSTOR_AUTO_ROUNDS.rounds)).toEqual(counts);
	});

	it('hold the automatic rounds in the place of the count they play, a step going either side', () => {
		const steps = roundChoices(IMPOSTOR_AUTO);
		const at = steps.indexOf(IMPOSTOR_AUTO);
		expect(steps).toEqual([1, 2, IMPOSTOR_AUTO, 4, 5, 6, 7, 8, 9, 10]);
		expect(steps[at - 1]).toBe(IMPOSTOR_AUTO_ROUNDS.rounds - 1);
		expect(steps[at + 1]).toBe(IMPOSTOR_AUTO_ROUNDS.rounds + 1);
	});

	it('come back to the automatic rounds only with the normal pace, which sends them', () => {
		for (const held of [1, 2, IMPOSTOR_AUTO_ROUNDS.rounds, 4, 10])
			expect(roundChoices(held), String(held)).not.toContain(IMPOSTOR_AUTO);
		expect(paceChange('normal', HELD).rounds).toBe(IMPOSTOR_AUTO);
	});

	it('take a count a newer server holds at the end, so that it shows as picked', () => {
		expect(roundChoices(12).at(-1)).toBe(12);
	});

	it('show the automatic rounds as the count they play, and any other count as it is', () => {
		expect(roundsShown(IMPOSTOR_AUTO)).toBe(String(IMPOSTOR_AUTO_ROUNDS.rounds));
		expect(roundsShown(IMPOSTOR_AUTO)).toBe('3');
		expect(roundsShown(5)).toBe('5');
	});

	it('offer the production client’s discussion, vote and timers', () => {
		expect(DISCUSSION_CHOICES).toEqual(IMPOSTOR_DISCUSSION_SECONDS);
		expect(VOTE_CHOICES).toEqual([20, 30, 45, 60]);
		expect(SCALE_CHOICES).toEqual(IMPOSTOR_TIME_SCALES);
		expect(SCALE_CHOICES.map((scale) => en[SCALE_NAMES[scale] ?? 'option.timersNormal'])).toEqual([
			'Normal',
			'×1,5',
			'×2',
		]);
	});
});

describe('the choices with the value the room holds', () => {
	it('are the same when it’s one of them, or there’s none', () => {
		expect(withHeld(['a', 'b'], 'a')).toEqual(['a', 'b']);
		expect(withHeld(['a', 'b'], undefined)).toEqual(['a', 'b']);
	});

	it('take one a newer server holds at the end, so that it shows as picked', () => {
		expect(withHeld(['a', 'b'], 'c')).toEqual(['a', 'b', 'c']);
	});
});
