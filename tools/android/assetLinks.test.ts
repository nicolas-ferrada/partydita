import { describe, expect, it } from 'vitest';
import { ANDROID_APPS, ASSET_LINKS_FILE, assetLinks } from './assetLinks.ts';

// A SHA-256 as Android and Play Console write it: 32 bytes in capital hex, colon-separated.
const FINGERPRINT = /^[0-9A-F]{2}(?::[0-9A-F]{2}){31}$/;

describe('assetLinks', () => {
	it("is served at the site's root, where Android looks for it", () => {
		expect(ASSET_LINKS_FILE).toBe('.well-known/assetlinks.json');
	});

	it("names only the dev app on the test build's site", () => {
		expect(JSON.parse(assetLinks('test') ?? '')).toEqual([
			{
				relation: ['delegate_permission/common.handle_all_urls'],
				target: {
					namespace: 'android_app',
					package_name: 'com.partydita.app.dev',
					sha256_cert_fingerprints: ANDROID_APPS.test?.fingerprints,
				},
			},
		]);
	});

	it("names only the store app on production's site", () => {
		const statements = JSON.parse(assetLinks('production') ?? '') as readonly {
			readonly target: { readonly package_name: string };
		}[];
		expect(statements.map(({ target }) => target.package_name)).toEqual(['com.partydita.app']);
	});

	it('writes nothing for a mode with no app, as the dev server', () => {
		expect(assetLinks('development')).toBeUndefined();
		expect(assetLinks('toString')).toBeUndefined();
	});

	it('gives every app at least one fingerprint, each in the shape Android checks', () => {
		for (const app of Object.values(ANDROID_APPS)) {
			expect(app.fingerprints.length).toBeGreaterThan(0);
			for (const fingerprint of app.fingerprints) expect(fingerprint).toMatch(FINGERPRINT);
		}
	});

	it('takes the apps it is given', () => {
		const apps = { test: { packageName: 'com.example.app', fingerprints: ['AA'] } };
		expect(assetLinks('test', apps)).toContain('"com.example.app"');
		expect(assetLinks('production', apps)).toBeUndefined();
	});
});
