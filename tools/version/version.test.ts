import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readVersion, versionIn } from './version.ts';

const ROOT = resolve(import.meta.dirname, '../..');

describe('versionIn', () => {
	it('gives the version a package.json holds', () => {
		expect(versionIn({ name: 'partydita', version: '0.58.0' })).toBe('0.58.0');
		expect(versionIn({ version: '1.10.203' })).toBe('1.10.203');
	});

	it('throws on a package.json without a release’s version', () => {
		for (const json of [
			{},
			{ version: 58 },
			{ version: '' },
			{ version: '0.58' },
			{ version: 'v0.58.0' },
			{ version: '0.58.0-rc.1' },
			{ version: '00.58.0' },
			null,
			'0.58.0',
		]) {
			expect(() => versionIn(json), JSON.stringify(json)).toThrow(/version/);
		}
	});
});

describe('the app’s version', () => {
	it('is the repo’s package.json’s, a release’s', () => {
		const json: unknown = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'));
		expect(readVersion()).toBe(versionIn(json));
	});

	it('has its section in CHANGELOG.md', () => {
		const changelog = readFileSync(resolve(ROOT, 'CHANGELOG.md'), 'utf8');
		const sections = [...changelog.matchAll(/^## (\S+)/gm)].map(([, version]) => version);
		expect(sections).toContain(readVersion());
	});
});
