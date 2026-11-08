import {
	IMPOSTOR_AUTO,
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
import { CATEGORY_ICONS, OTHER_CATEGORY } from '../icons';
import { en } from '../texts/en';
import { es } from '../texts/es';
import {
	CATEGORY_CHOICES,
	CATEGORY_ORDER,
	categoryIcon,
	categoryName,
	DISCUSSION_CHOICES,
	paceChange,
	paceDefaultsOf,
	paceOf,
	readPaceDefaults,
	regionName,
	regionPlayed,
	regionsOf,
	ROUND_CHOICES,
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

	it('each have a name of their own in both languages, and an icon', () => {
		for (const id of CATEGORY_CHOICES) {
			expect(categoryName(id), id).not.toBe('category.other');
			expect(es[categoryName(id)], id).toBeTruthy();
		}
		for (const id of CATEGORY_ORDER) expect(categoryIcon(id), id).toBe(CATEGORY_ICONS[id]);
	});

	it('name and draw one this app doesn’t know as another category', () => {
		for (const id of ['a_newer_one', 'constructor', 'other']) {
			expect(categoryName(id), id).toBe('category.other');
			expect(categoryIcon(id), id).toBe(OTHER_CATEGORY);
		}
	});

	it('use the production client’s names', () => {
		expect(en['category.fruits_vegetables']).toBe('Fruits & vegetables');
		expect(es['category.gaming_gear']).toBe('Consolas y setup gamer');
	});
});

describe('the Impostor’s regional words', () => {
	it('are the room’s content language’s, the neutral ones first', () => {
		expect(regionsOf('es')).toEqual([NEUTRAL_REGION, 'AR', 'CL', 'CO', 'MX', 'PE', 'ES']);
		expect(regionsOf('en')).toEqual([NEUTRAL_REGION, 'UK']);
	});

	it('play as the neutral ones in another content language', () => {
		expect(regionPlayed('UK', 'es')).toBe(NEUTRAL_REGION);
		expect(regionPlayed('AR', 'es')).toBe('AR');
		expect(regionPlayed('XX', 'es')).toBe('XX');
	});

	it('name the neutral ones by the room’s content language, and others by their country', () => {
		expect(en[regionName(NEUTRAL_REGION, 'es')]).toBe('Neutral');
		expect(en[regionName(NEUTRAL_REGION, 'en')]).toBe('US');
		expect(es[regionName('UK', 'en')]).toBe('Reino Unido');
		expect(regionName('XX', 'es')).toBe('region.other');
	});
});

describe('the Impostor’s advanced options', () => {
	it('offer only values the room takes', () => {
		for (const rounds of ROUND_CHOICES)
			expect(selectImpostor({ rounds }), String(rounds)).not.toBeNull();
		for (const discussionSec of DISCUSSION_CHOICES)
			expect(selectImpostor({ discussionSec })).not.toBeNull();
		for (const voteSec of VOTE_CHOICES) expect(selectImpostor({ voteSec })).not.toBeNull();
		for (const timeScale of SCALE_CHOICES) expect(selectImpostor({ timeScale })).not.toBeNull();
	});

	it('step the rounds from the server’s own pick through each count the room takes', () => {
		expect(ROUND_CHOICES[0]).toBe(IMPOSTOR_AUTO);
		expect(ROUND_CHOICES.slice(1)).toEqual(
			Array.from({ length: IMPOSTOR_RANGES.rounds.max }, (_, i) => i + 1),
		);
	});

	it('offer the production client’s discussion, vote and timers', () => {
		expect(DISCUSSION_CHOICES).toEqual(IMPOSTOR_DISCUSSION_SECONDS);
		expect(VOTE_CHOICES).toEqual([20, 30, 45, 60]);
		expect(SCALE_CHOICES).toEqual(IMPOSTOR_TIME_SCALES);
		expect(SCALE_CHOICES.map((scale) => en[SCALE_NAMES[scale] ?? 'option.auto'])).toEqual([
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
