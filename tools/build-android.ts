// The Android app's build (apps/android): the store's bundle for Google Play, signed with the upload
// key from the environment, or with --dev the dev app's APK, signed with the machine's debug key,
// which opens the test build's site. Its version is the client's, and its code grows with it
// (./android/version.ts). It then reads who signed what it built, and fails where the store's site
// doesn't name that key, so that no bundle goes to Play that would open with the browser's bar.
import { execFileSync, spawnSync, type SpawnSyncOptions } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { ANDROID_APPS } from './android/assetLinks.ts';
import { versionCode } from './android/version.ts';

const ROOT = join(import.meta.dirname, '..');
const PROJECT = join(ROOT, 'apps/android');
const WINDOWS = process.platform === 'win32';

/** Each build: its Gradle task, the client build whose site it opens, and what it writes. */
const BUILDS = {
	store: {
		task: 'bundleStoreRelease',
		mode: 'production',
		output: 'app/build/outputs/bundle/storeRelease/app-store-release.aab',
		extension: 'aab',
	},
	dev: {
		task: 'assembleDevDebug',
		mode: 'test',
		output: 'app/build/outputs/apk/dev/debug/app-dev-debug.apk',
		extension: 'apk',
	},
} as const;

/** The SDK's folder, from the environment or the project's local.properties. */
function sdkFolder(): string | undefined {
	const fromEnv = process.env['ANDROID_HOME'] ?? process.env['ANDROID_SDK_ROOT'];
	if (fromEnv) return fromEnv;
	const local = join(PROJECT, 'local.properties');
	if (!existsSync(local)) return undefined;
	const line = /^sdk\.dir=(.+)$/m.exec(readFileSync(local, 'utf8'))?.[1];
	return line?.replace(/\\(.)/g, '$1');
}

/** Why the build can't run here, if it can't: never a value from the environment. */
function refusals(store: boolean, sdk: string | undefined): string[] {
	const reasons: string[] = [];
	if (!sdk)
		reasons.push('No Android SDK: set ANDROID_HOME, or sdk.dir in apps/android/local.properties.');
	if (!store) return reasons;
	const keystore = process.env['PARTYDITA_UPLOAD_KEYSTORE'];
	if (!keystore) reasons.push("PARTYDITA_UPLOAD_KEYSTORE isn't set: the upload key's file.");
	else if (!existsSync(keystore)) reasons.push('PARTYDITA_UPLOAD_KEYSTORE names no file.');
	if (!process.env['PARTYDITA_UPLOAD_KEY_PASSWORD'])
		reasons.push("PARTYDITA_UPLOAD_KEY_PASSWORD isn't set: the upload key's password.");
	return reasons;
}

/**
 * Runs `command` through the shell, which a Windows batch file needs. Every part of it is this
 * file's own, or a path, quoted, or a version checked as digits (./android/version.ts).
 */
const run = (command: string, options: SpawnSyncOptions) =>
	spawnSync(command, { ...options, shell: true });

/** A SHA-256 fingerprint as the asset links write it: colons between upper-case pairs. */
const fingerprint = (hex: string): string =>
	hex
		.replace(/[^0-9a-f]/gi, '')
		.toUpperCase()
		.replace(/(..)(?!$)/g, '$1:');

/** The SHA-256 of the certificate that signed `file`: a bundle by its JAR signature, an APK by apksigner's reading. */
function signer(file: string, sdk: string): string | undefined {
	if (file.endsWith('.aab')) {
		const printed = execFileSync('keytool', ['-printcert', '-jarfile', file], { encoding: 'utf8' });
		const hex = /SHA256:\s*([0-9A-F:]+)/i.exec(printed)?.[1];
		return hex && fingerprint(hex);
	}
	const tools = join(sdk, 'build-tools');
	const latest = readdirSync(tools)
		.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
		.at(-1);
	if (!latest) return undefined;
	const apksigner = join(tools, latest, WINDOWS ? 'apksigner.bat' : 'apksigner');
	const printed = String(run(`"${apksigner}" verify --print-certs "${file}"`, {}).stdout);
	const hex = /certificate SHA-256 digest:\s*([0-9a-f]+)/i.exec(printed)?.[1];
	return hex && fingerprint(hex);
}

function main(): boolean {
	const { values } = parseArgs({ options: { dev: { type: 'boolean', default: false } } });
	const build = values.dev ? BUILDS.dev : BUILDS.store;
	const sdk = sdkFolder();
	const reasons = refusals(!values.dev, sdk);
	if (reasons.length > 0 || !sdk) {
		for (const reason of reasons) console.error(reason);
		return false;
	}

	const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
		version: string;
	};
	const code = versionCode(version);
	console.log(`Building the ${values.dev ? 'dev' : 'store'} app, ${version} (${code})...`);
	const gradlew = join(PROJECT, WINDOWS ? 'gradlew.bat' : 'gradlew');
	// Gradle reads a relative path from its own module's folder: it gets the file checked above.
	const keystore = process.env['PARTYDITA_UPLOAD_KEYSTORE'];
	const env: NodeJS.ProcessEnv = { ...process.env, ANDROID_HOME: sdk };
	if (keystore) env['PARTYDITA_UPLOAD_KEYSTORE'] = resolve(keystore);
	const gradle = run(
		// No daemon: a build now and then, whose JVM would otherwise stay on, holding its memory.
		`"${gradlew}" --no-daemon ${build.task} -Ppartydita.versionName=${version} -Ppartydita.versionCode=${code}`,
		{ cwd: PROJECT, stdio: 'inherit', env },
	);
	if (gradle.status !== 0) {
		console.error('Gradle failed.');
		return false;
	}

	const built = join(PROJECT, build.output);
	const named = join(
		PROJECT,
		'build',
		`partydita-${version}${values.dev ? '-dev' : ''}.${build.extension}`,
	);
	mkdirSync(join(PROJECT, 'build'), { recursive: true });
	copyFileSync(built, named);

	const signed = signer(named, sdk);
	const vouched = ANDROID_APPS[build.mode]?.fingerprints ?? [];
	console.log(`Signed by ${signed ?? 'nobody it could read'}.`);
	if (!signed || !vouched.includes(signed)) {
		const site = build.mode === 'test' ? "the test build's site" : "production's site";
		const problem = `${site} doesn't name that key (tools/android/assetLinks.ts): the app would open with the browser's bar.`;
		// The dev app is for trying out, and another machine's debug key is another key: it still installs.
		if (values.dev) console.warn(`Note: ${problem}`);
		else {
			console.error(problem);
			return false;
		}
	}
	console.log(`Built ${named}`);
	return true;
}

try {
	if (!main()) process.exitCode = 1;
} catch (error) {
	console.error(error);
	process.exitCode = 1;
}
