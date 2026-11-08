import { describe, expect, it } from 'vitest';
import { paceSummary } from './pace';
import { nameOf, pointsOf } from './points';
import type { KitTranslate } from './texts';

const kit = ((key: string, params?: Readonly<Record<string, string | number>>) =>
	[key, ...Object.values(params ?? {})].join(' ')) as KitTranslate;

describe('pointsOf', () => {
	it('says one point and many apart', () => {
		expect(pointsOf(kit, 1)).toBe('kit.point');
		expect(pointsOf(kit, 0)).toBe('kit.points 0');
		expect(pointsOf(kit, 12)).toBe('kit.points 12');
	});
});

describe('nameOf', () => {
	it('marks the player, and one who’s away', () => {
		expect(nameOf(kit, 'Ana')).toBe('Ana');
		expect(nameOf(kit, 'Ana', { you: true })).toBe('kit.you Ana');
		expect(nameOf(kit, 'Ana', { away: true })).toBe('kit.away Ana');
		expect(nameOf(kit, 'Ana', { you: true, away: true })).toBe('kit.away kit.you Ana');
	});
});

describe('paceSummary', () => {
	it('says the pace and about how long it plays, or that it’s custom', () => {
		expect(paceSummary(kit, { pace: 'normal', minutes: 8 })).toBe(
			'kit.paceIs kit.normal kit.minutes 8',
		);
		expect(paceSummary(kit, null)).toBe('kit.custom');
	});
});
