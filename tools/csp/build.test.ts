import { describe, expect, it } from 'vitest';
import { buildProblem, entryScript, namedBuild, sameCommit } from './build.ts';

// As the minifier writes the client's entry: the object between the app's other settings.
const ENTRY =
	'Bm(Ab,{target:document.body,props:{platform:rb,i18n:ab,build:{version:`0.58.0`,commit:`637d285`},plazaLoader:Td({window})}})';

describe('namedBuild', () => {
	it('finds the version and the commit the entry names, as the minifier writes them', () => {
		expect(namedBuild(ENTRY)).toEqual({ version: '0.58.0', commit: '637d285' });
	});

	it('finds them in any quotes, with spaces', () => {
		expect(namedBuild(`build: { version: "1.2.3", commit: "a1b2c3d4e5" }`)).toEqual({
			version: '1.2.3',
			commit: 'a1b2c3d4e5',
		});
		expect(namedBuild(`{version:'0.58.10',commit:'dev'}`)).toEqual({
			version: '0.58.10',
			commit: 'dev',
		});
	});

	it('finds nothing in an entry without them, or with only part of them', () => {
		expect(namedBuild('props:{platform:rb,commit:`637d285`}')).toBeUndefined();
		expect(namedBuild('{version:`0.58.0`}')).toBeUndefined();
		expect(namedBuild('{version:`0.58.0",commit:`637d285`}')).toBeUndefined();
		expect(namedBuild('{version:`0.58.0`,commit:`not-a-hash`}')).toBeUndefined();
		expect(namedBuild('{version:2,commit:`637d285`}')).toBeUndefined();
	});
});

describe('sameCommit', () => {
	it('matches a hash with itself, and a short hash with the whole one it starts', () => {
		const whole = '637d285a6c1e0f9b3d2c4e5f60718293a4b5c6d7';
		expect(sameCommit('637d285', '637d285')).toBe(true);
		expect(sameCommit('637d285', whole)).toBe(true);
		expect(sameCommit(whole, '637d2')).toBe(true);
		expect(sameCommit('637D285', '637d285')).toBe(true);
		expect(sameCommit('dev', 'dev')).toBe(true);
	});

	it('tells other commits apart, and a hash too short to say', () => {
		expect(sameCommit('637d285', '05fcd52')).toBe(false);
		expect(sameCommit('637d285', '637d286')).toBe(false);
		expect(sameCommit('637d285', '637')).toBe(false);
		expect(sameCommit('637d285', '')).toBe(false);
		expect(sameCommit('dev', 'de')).toBe(false);
		expect(sameCommit('637d285', 'HEAD')).toBe(false);
	});
});

describe('buildProblem', () => {
	const found = { version: '0.58.0', commit: '637d285' };

	it('finds nothing wrong with the build expected, or with any build when none is', () => {
		expect(buildProblem(found, { version: '0.58.0', commit: '637d285' })).toBeUndefined();
		expect(buildProblem(found, { commit: '637d285a6c1e' })).toBeUndefined();
		expect(buildProblem(found, {})).toBeUndefined();
	});

	it('fails another commit, naming the one the entry names', () => {
		expect(buildProblem(found, { commit: '05fcd52' })).toBe(
			'Its entry names commit 637d285, not 05fcd52.',
		);
	});

	it('fails another version, naming the one the entry names', () => {
		expect(buildProblem(found, { version: '0.59.0', commit: '637d285' })).toBe(
			'Its entry names version 0.58.0, not 0.59.0.',
		);
	});

	it('fails an entry that names no build, when one is expected', () => {
		expect(buildProblem(undefined, { commit: '637d285' })).toBe(
			'Its entry names no version and commit.',
		);
		expect(buildProblem(undefined, {})).toBeUndefined();
	});
});

describe('entryScript', () => {
	it('finds the page’s module script, as the build writes it', () => {
		expect(
			entryScript(
				'<head><link rel="modulepreload" href="/assets/a.js"><script type="module" crossorigin src="/assets/index-QmHI5i-a.js"></script></head>',
			),
		).toBe('/assets/index-QmHI5i-a.js');
		expect(entryScript('<script src="/assets/x.js" type="module"></script>')).toBe('/assets/x.js');
	});

	it('finds nothing on a page without one', () => {
		expect(entryScript('<script src="/old.js"></script>')).toBeUndefined();
		expect(entryScript('<p>Maintenance</p>')).toBeUndefined();
	});
});
