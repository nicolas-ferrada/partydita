import { describe, expect, it } from 'vitest';
import { versionCode } from './version';

describe('versionCode', () => {
	it('counts the major, the minor and the patch, each in its own place', () => {
		expect(versionCode('0.62.0')).toBe(62_000);
		expect(versionCode('0.62.1')).toBe(62_001);
		expect(versionCode('1.0.0')).toBe(1_000_000);
		expect(versionCode('2.3.4')).toBe(2_003_004);
	});

	it('grows with every version', () => {
		const versions = [
			'0.61.0',
			'0.61.9',
			'0.62.0',
			'0.99.999',
			'1.0.0',
			'1.0.1',
			'1.1.0',
			'10.0.0',
		];
		const codes = versions.map(versionCode);
		expect(codes).toEqual([...codes].sort((a, b) => a - b));
		expect(new Set(codes).size).toBe(codes.length);
	});

	it('stays above the codes the listing already holds, which counted builds in the low thousands', () => {
		expect(versionCode('0.62.0')).toBeGreaterThan(10_000);
	});

	it('stays within the most Google Play takes', () => {
		expect(versionCode('999.999.999')).toBeLessThanOrEqual(2_100_000_000);
	});

	it("refuses a version it can't count", () => {
		expect(() => versionCode('0.62')).toThrow();
		expect(() => versionCode('0.62.0-beta')).toThrow();
		expect(() => versionCode('0.1000.0')).toThrow();
	});
});
