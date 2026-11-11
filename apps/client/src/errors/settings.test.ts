import { describe, expect, it } from 'vitest';
import { releaseOf, reportSettings } from './settings';

const CONFIG = { key: 'publickey', project: '42', environment: 'dev' };

describe('releaseOf', () => {
	it("names a build's release as its reports carry it", () => {
		expect(releaseOf('abc1234')).toBe('partydita@abc1234');
		expect(reportSettings(CONFIG, 'abc1234')?.release).toBe(releaseOf('abc1234'));
	});
});

describe('reportSettings', () => {
	it('gives the settings, with the release named after the build', () => {
		expect(reportSettings(CONFIG, 'abc1234')).toEqual({
			...CONFIG,
			release: 'partydita@abc1234',
		});
	});

	it('trims what the env file gives', () => {
		expect(reportSettings({ key: ' abc ', project: '42 ', environment: ' prod' }, 'dev')).toEqual({
			key: 'abc',
			project: '42',
			environment: 'prod',
			release: 'partydita@dev',
		});
	});

	it('gives none without the key, the project or the environment', () => {
		expect(reportSettings({ ...CONFIG, key: undefined }, 'abc1234')).toBeUndefined();
		expect(reportSettings({ ...CONFIG, project: '' }, 'abc1234')).toBeUndefined();
		expect(reportSettings({ ...CONFIG, environment: '  ' }, 'abc1234')).toBeUndefined();
	});

	it("gives none when one of them isn't a plain value", () => {
		expect(reportSettings({ ...CONFIG, project: '42/../1' }, 'abc1234')).toBeUndefined();
		expect(reportSettings({ ...CONFIG, key: 'abc&x=1' }, 'abc1234')).toBeUndefined();
		expect(reportSettings({ ...CONFIG, environment: 'dev prod' }, 'abc1234')).toBeUndefined();
	});
});
