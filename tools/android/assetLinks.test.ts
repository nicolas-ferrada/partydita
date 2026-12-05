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

	it("names Google Play's app signing key first on production's site, then the upload key", () => {
		const statements = JSON.parse(assetLinks('production') ?? '') as readonly {
			readonly target: { readonly sha256_cert_fingerprints: readonly string[] };
		}[];
		expect(statements[0]?.target.sha256_cert_fingerprints).toEqual([
			'2F:1A:AE:C7:0A:67:B1:8D:9B:33:49:EB:AD:D1:22:18:DE:85:AE:D7:85:C6:0A:54:74:60:1B:5E:33:F4:2C:67',
			'9D:E3:6C:EB:FD:F3:43:C3:DF:45:CE:E5:CD:21:D8:FC:E3:03:00:AE:61:DC:E7:8E:54:D2:85:D3:7B:99:F3:87',
		]);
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
