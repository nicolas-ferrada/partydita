import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ANDROID_APPS } from './assetLinks';

const ROOT = join(import.meta.dirname, '../..');
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

/** Each flavor of the Android app, and the client build whose site it opens. */
const FLAVORS = [
	{ flavor: 'dev', mode: 'test' },
	{ flavor: 'store', mode: 'production' },
] as const;

/** What `app/build.gradle.kts` sets for a flavor: its package and its site's host. */
function gradleFlavor(flavor: string): {
	applicationId: string | undefined;
	host: string | undefined;
} {
	const gradle = read('apps/android/app/build.gradle.kts');
	const block = new RegExp(`create\\("${flavor}"\\) \\{([^}]*)\\}`).exec(gradle)?.[1] ?? '';
	return {
		applicationId: /applicationId = "([^"]+)"/.exec(block)?.[1],
		host: /manifestPlaceholders\["host"\] = "([^"]+)"/.exec(block)?.[1],
	};
}

describe('the Android app', () => {
	it('declares the site settings activity, which the browser helper switches on every launch', () => {
		const manifest = read('apps/android/app/src/main/AndroidManifest.xml');
		const activity = 'com.google.androidbrowserhelper.trusted.ManageDataLauncherActivity';
		// Android throws, closing the app as it opens, when a launch switches an undeclared activity.
		expect(manifest).toContain(`<activity android:name="${activity}">`);
		expect(manifest).toContain(`android:manageSpaceActivity="${activity}"`);
	});

	describe.each(FLAVORS)('its $flavor flavor', ({ flavor, mode }) => {
		const site = /^VITE_SITE_ORIGIN=(.+)$/m.exec(read(`apps/client/.env.${mode}`))?.[1];
		const { applicationId, host } = gradleFlavor(flavor);

		it("is the app its build's site vouches for", () => {
			expect(applicationId).toBe(ANDROID_APPS[mode]?.packageName);
		});

		it("opens its build's site", () => {
			expect(site).toBeDefined();
			expect(`https://${host}`).toBe(site);
		});

		it("vouches for its build's site", () => {
			const strings = read(`apps/android/app/src/${flavor}/res/values/strings.xml`);
			const sites = [...strings.matchAll(/\\"site\\": \\"([^\\]+)\\"/g)].map((match) => match[1]);
			expect(sites).toEqual([site]);
		});
	});

	// The dev app sits beside the store's on the same phone: its icon wears the DEV tag, so the two
	// are never confused. Gradle lays the dev flavor's icons over the main ones.
	it("wears its own icon in the dev flavor, in each of the main icon's densities, and the store's doesn't", () => {
		const res = (source: string): string => join(ROOT, `apps/android/app/src/${source}/res`);
		const icons = readdirSync(res('main'))
			.filter((dir) => dir.startsWith('mipmap-') && !dir.startsWith('mipmap-anydpi'))
			.flatMap((dir) =>
				['ic_launcher.png', 'ic_launcher_foreground.png'].map((file) => `${dir}/${file}`),
			);
		expect(icons).toHaveLength(10);
		for (const icon of icons) {
			const dev = join(res('dev'), icon);
			expect(existsSync(dev), icon).toBe(true);
			expect(readFileSync(dev).equals(readFileSync(join(res('main'), icon))), icon).toBe(false);
		}
		expect(readdirSync(res('store')).filter((dir) => dir.startsWith('mipmap-'))).toEqual([]);
	});
});
