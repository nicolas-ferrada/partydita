import { describe, expect, it } from 'vitest';
import {
	UPLOAD_SETTINGS,
	isSourceMap,
	missingSettings,
	namesSourceMap,
	redact,
	skippedNote,
	uploadArgs,
} from './sourceMaps.ts';

const SET = {
	SENTRY_AUTH_TOKEN: 'a-token',
	SENTRY_ORG: 'an-org',
	SENTRY_PROJECT: 'a-project',
};

describe('missingSettings', () => {
	it('lacks nothing when the environment has every setting', () => {
		expect(missingSettings({ ...SET, PATH: '/bin' })).toEqual([]);
	});

	it('names each setting the environment lacks, in order', () => {
		expect(missingSettings({})).toEqual([...UPLOAD_SETTINGS]);
		expect(missingSettings({ SENTRY_AUTH_TOKEN: 'a-token' })).toEqual([
			'SENTRY_ORG',
			'SENTRY_PROJECT',
		]);
	});

	it('counts a blank setting as lacking', () => {
		expect(missingSettings({ ...SET, SENTRY_AUTH_TOKEN: '', SENTRY_ORG: '  ' })).toEqual([
			'SENTRY_AUTH_TOKEN',
			'SENTRY_ORG',
		]);
	});
});

describe('skippedNote', () => {
	it('says the upload was skipped, and which settings are missing, by name', () => {
		expect(skippedNote(['SENTRY_AUTH_TOKEN'])).toBe(
			"The source maps' upload was skipped: SENTRY_AUTH_TOKEN isn't set in the environment.",
		);
		expect(skippedNote(['SENTRY_ORG', 'SENTRY_PROJECT'])).toBe(
			"The source maps' upload was skipped: SENTRY_ORG and SENTRY_PROJECT aren't set in the environment.",
		);
		expect(skippedNote([...UPLOAD_SETTINGS])).toBe(
			"The source maps' upload was skipped: SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT aren't set in the environment.",
		);
	});
});

describe('uploadArgs', () => {
	it("uploads the build's folder for the release, as served from any origin's root, naming no token, organization or project", () => {
		expect(uploadArgs('partydita@abc1234', 'apps/client/dist')).toEqual([
			'sourcemaps',
			'upload',
			'--release',
			'partydita@abc1234',
			'--url-prefix',
			'~/',
			'apps/client/dist',
		]);
	});
});

describe('redact', () => {
	it("hides each setting's value wherever it shows, by the setting's name", () => {
		expect(redact('> Organization: an-org\n> Projects: a-project, an-org', SET)).toBe(
			'> Organization: <SENTRY_ORG>\n> Projects: <SENTRY_PROJECT>, <SENTRY_ORG>',
		);
		expect(redact('error: token a-token was refused', SET)).toBe(
			'error: token <SENTRY_AUTH_TOKEN> was refused',
		);
	});

	it('hides a value whole when it holds another one', () => {
		const env = { ...SET, SENTRY_ORG: 'party', SENTRY_PROJECT: 'party-web' };
		expect(redact('party-web of party', env)).toBe('<SENTRY_PROJECT> of <SENTRY_ORG>');
	});

	it('leaves the text alone for a setting that is missing or blank', () => {
		expect(redact('> Release: partydita@abc1234', { SENTRY_ORG: '', SENTRY_PROJECT: ' ' })).toBe(
			'> Release: partydita@abc1234',
		);
	});

	it('hides other settings of the environment nowhere', () => {
		expect(redact('PATH is /bin', { ...SET, PATH: '/bin' })).toBe('PATH is /bin');
	});
});

describe('isSourceMap', () => {
	it("tells a built file's source map from the file", () => {
		expect(isSourceMap('assets/index-abc.js.map')).toBe(true);
		expect(isSourceMap('assets/index-abc.css.map')).toBe(true);
		expect(isSourceMap('assets/index-abc.js')).toBe(false);
		expect(isSourceMap('assets/map-abc.png')).toBe(false);
	});
});

describe('namesSourceMap', () => {
	it("finds the comment that points at a file's source map", () => {
		expect(namesSourceMap('let a=1;\n//# sourceMappingURL=index-abc.js.map\n')).toBe(true);
		expect(namesSourceMap('a{color:red}\n/*# sourceMappingURL=index-abc.css.map */')).toBe(true);
		expect(namesSourceMap('let a=1;\n//@ sourceMappingURL=index-abc.js.map')).toBe(true);
		expect(namesSourceMap('let a=1;//# sourceMappingURL=data:application/json;base64,e30=')).toBe(
			true,
		);
	});

	it('finds none in a file without it', () => {
		expect(namesSourceMap('let a=1;\n')).toBe(false);
		expect(namesSourceMap('const key = "sourceMappingURL";')).toBe(false);
	});
});
