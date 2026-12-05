// The Digital Asset Links file each build's site serves, which names the Android app that opens it
// and the keys that app is signed with: Android opens the site full screen in that app, and gives
// it the site's links, only once the site vouches for it.

/** Where the file is served, at the site's root (RFC 8615). */
export const ASSET_LINKS_FILE = '.well-known/assetlinks.json';

/** An Android app, by its package and the SHA-256 of each certificate it may be signed with. */
interface AndroidApp {
	readonly packageName: string;
	readonly fingerprints: readonly string[];
}

/**
 * The app each build's site opens in, by the build's mode. Each origin vouches only for its own
 * app, so that no build's site trusts an app signed for another's. A mode not here, as the dev
 * server's, writes no file.
 */
export const ANDROID_APPS: Readonly<Record<string, AndroidApp>> = {
	// The test build's site, the dev app, installed beside the store's: a debug build, signed with
	// the debug key it's built with.
	test: {
		packageName: 'com.partydita.app.dev',
		fingerprints: [
			'11:04:37:29:61:60:8A:A2:65:2E:5B:47:AF:D9:6F:E8:86:B5:BA:22:C3:9C:0B:BF:BB:E3:BD:03:C9:FB:E4:74',
		],
	},
	// Production's site, the store app: first Google Play's app signing key, which signs what players
	// install from the store, as Play Console shows it; then the upload key, which signs what goes to
	// Play, and a store build installed by hand.
	production: {
		packageName: 'com.partydita.app',
		fingerprints: [
			'2F:1A:AE:C7:0A:67:B1:8D:9B:33:49:EB:AD:D1:22:18:DE:85:AE:D7:85:C6:0A:54:74:60:1B:5E:33:F4:2C:67',
			'9D:E3:6C:EB:FD:F3:43:C3:DF:45:CE:E5:CD:21:D8:FC:E3:03:00:AE:61:DC:E7:8E:54:D2:85:D3:7B:99:F3:87',
		],
	},
};

/**
 * The file's contents for a build's mode, or none where the mode has no app. Its one statement is
 * the relation that App Links and a Trusted Web Activity both check.
 */
export function assetLinks(
	mode: string,
	apps: Readonly<Record<string, AndroidApp>> = ANDROID_APPS,
): string | undefined {
	const app = Object.hasOwn(apps, mode) ? apps[mode] : undefined;
	if (!app) return undefined;
	const statement = {
		relation: ['delegate_permission/common.handle_all_urls'],
		target: {
			namespace: 'android_app',
			package_name: app.packageName,
			sha256_cert_fingerprints: app.fingerprints,
		},
	};
	return `${JSON.stringify([statement], null, '\t')}\n`;
}
