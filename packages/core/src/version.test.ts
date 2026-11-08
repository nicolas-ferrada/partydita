import { describe, expect, it } from 'vitest';
import { buildIn, isNewer, versionFile, VERSION_FILE } from './version';

const OWN = 1_762_500_000_000;

describe('VERSION_FILE', () => {
	it('is a name at the build’s root, which a page fetches relative to itself', () => {
		expect(VERSION_FILE).toBe('version.json');
	});
});

describe('versionFile', () => {
	it('writes a build number that reading the file gives back', () => {
		expect(buildIn(JSON.parse(versionFile(OWN)))).toBe(OWN);
	});
});

describe('isNewer', () => {
	it('is true for a higher build number', () => {
		expect(isNewer(OWN, { build: OWN + 1 })).toBe(true);
		expect(isNewer(OWN, JSON.parse(versionFile(OWN + 60_000)))).toBe(true);
	});

	it('is false for the same build number, or a lower one, as while a deploy spreads', () => {
		expect(isNewer(OWN, { build: OWN })).toBe(false);
		expect(isNewer(OWN, { build: OWN - 1 })).toBe(false);
	});

	it('is false for a missing file', () => {
		expect(isNewer(OWN, undefined)).toBe(false);
		expect(isNewer(OWN, null)).toBe(false);
	});

	it('is false for a file off its shape', () => {
		const offShape: unknown[] = [
			{},
			[],
			'2000000000000',
			OWN + 1,
			{ build: String(OWN + 1) },
			{ build: null },
			{ build: Number.NaN },
			{ build: Number.POSITIVE_INFINITY },
			{ build: OWN + 0.5 },
			{ build: Number.MAX_SAFE_INTEGER + 2 },
			{ version: OWN + 1 },
		];
		for (const json of offShape) expect(isNewer(OWN, json), JSON.stringify(json)).toBe(false);
	});

	it('takes a file with fields it doesn’t know by its build number', () => {
		expect(isNewer(OWN, { build: OWN + 1, commit: 'abc1234' })).toBe(true);
	});
});
