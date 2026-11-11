// The CSP check: fails if the client's build, served under Discord's CSP, reports a violation, a
// console error or an uncaught exception in headless Chromium, or doesn't show its first screen and
// its plaza: the 3D plaza's first frame, drawn on the CPU, on the low tier and with the notice on
// drawing without the graphics card, or with WebGL2 off, the 2D plaza, with none of the 3D one's
// files requested. Before the loads, it fails if the page lacks the tags a shared room's link gets
// its preview written into, each once and in the shape the API's contract asks for, or if its
// entry doesn't name the build expected: the app's version and the checkout's commit, or the
// commit --commit names.
// With --url, it opens a deployed build instead, which must be served under Discord's CSP too, and
// whose entry must name the commit --commit names, where it's given.
// With --browser webkit, it runs the loads in WebKit, a stand-in for Safari, though not for an old
// iPhone's: WebKit can't be told to draw on the CPU, so there the 3D plaza's tier and the notice
// aren't judged.
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { buildCommit } from './commit/commit.ts';
import { buildProblem, entryScript, namedBuild, type ExpectedBuild } from './csp/build.ts';
import { BROWSERS, runLoads, type BrowserName, type Load } from './csp/browser.ts';
import { DISCORD_CSP_HEADER } from './csp/policy.ts';
import { previewTagProblems } from './csp/previewTags.ts';
import { serve } from './csp/serve.ts';
import { servedPolicyProblem } from './csp/served.ts';
import { formatLoad, formatVerdict, passed } from './csp/verdict.ts';
import { readBuild } from './size/build.ts';
import { PAGE, PLAZA } from './size/client.ts';
import { entryFiles, lazyFiles } from './size/entry.ts';
import { readVersion } from './version/version.ts';

// An element of the app's first screen: a load has rendered once it's visible.
const FIRST_SCREEN = 'h1';
// The plaza's host says how the plaza is going: drawn once the 3D plaza has drawn its first frame,
// or 2d once the 2D plaza shows.
const PLAZA_SHOWN = { '3d': '[data-plaza="drawn"]', '2d': '[data-plaza="2d"]' };
// The notice on drawing without the graphics card.
const SOFTWARE_NOTICE = '[data-notice="software"]';
// The 3D plaza's canvas, which says the tier it draws at.
const PLAZA_TIER = '[data-plaza] canvas[data-tier]';

// Discord opens an Activity with query parameters of its own. The names are Discord's, the values
// made up: the app must start whatever they are.
const DISCORD_MOBILE = new URLSearchParams({
	frame_id: 'csp-check-frame',
	instance_id: 'csp-check-instance',
	platform: 'mobile',
});

const PHONE = {
	viewport: { width: 390, height: 844 },
	deviceScaleFactor: 3,
	isMobile: true,
	hasTouch: true,
};

// The 3D plaza drawn on the CPU, as without a graphics card, so that it starts on the low tier and
// shows the notice whatever the machine has.
const LOADS: readonly Load[] = [
	{
		name: 'Desktop browser (1280x720)',
		path: '/',
		device: { viewport: { width: 1280, height: 720 } },
		drawing: 'cpu',
	},
	{
		name: "Phone in Discord (390x844, DPR 3, touch, Discord's query)",
		path: `/?${DISCORD_MOBILE}`,
		device: PHONE,
		drawing: 'cpu',
	},
	// WebGL2 alone is turned off, as on a device with only the first WebGL: the 3D plaza needs the
	// second.
	{
		name: "Phone in Discord without WebGL2 (390x844, DPR 3, touch, Discord's query)",
		path: `/?${DISCORD_MOBILE}`,
		device: PHONE,
		drawing: 'no-webgl2',
	},
];

/** Where the loads run, and how: the browser, and an installed Chrome to run as Chromium. */
interface Runner {
	readonly browser: BrowserName;
	readonly channel: string | undefined;
}

async function main(): Promise<boolean> {
	const { values } = parseArgs({
		options: {
			channel: { type: 'string' },
			url: { type: 'string' },
			commit: { type: 'string' },
			browser: { type: 'string', default: 'chromium' },
		},
	});
	const runner = { browser: browserNamed(values.browser), channel: values.channel };
	if (runner.browser !== 'chromium' && runner.channel !== undefined) {
		throw new Error('--channel picks an installed Chrome, so it goes with Chromium only.');
	}
	return values.url === undefined
		? checkBuild(runner, values.commit ?? buildCommit())
		: checkDeployed(values.url, runner, values.commit);
}

function browserNamed(name: string): BrowserName {
	const found = BROWSERS.find((browser) => browser === name);
	if (found === undefined) {
		throw new Error(`--browser takes ${BROWSERS.join(' or ')}, not ${name}.`);
	}
	return found;
}

/**
 * Builds the client and serves it on a local port, under Discord's CSP, once its entry is found to
 * name the app's version and `commit`.
 */
async function checkBuild(runner: Runner, commit: string): Promise<boolean> {
	console.log('Building the client...');
	const { manifest, files } = readBuild(resolve(import.meta.dirname, '..'));
	const text = (path: string | undefined) => {
		const file = files.find((built) => built.path === path);
		return file && new TextDecoder().decode(file.bytes);
	};
	if (!judgeTags(text(PAGE) ?? '')) return false;
	if (!judgeBuild(text(manifest[PAGE]?.file), { version: readVersion(), commit })) return false;
	const plazaFiles = lazyFiles(manifest, PLAZA, entryFiles(manifest, PAGE));
	const server = await serve(files, DISCORD_CSP_HEADER);
	try {
		console.log(`Serving it under Discord's CSP: ${DISCORD_CSP_HEADER}\n`);
		return await judgeLoads(server.url, runner, plazaFiles);
	} finally {
		await server.close();
	}
}

/**
 * Opens a deployed build at its own origin, once its page is found to come with Discord's CSP, and
 * its entry to name `commit`, where it's given.
 */
async function checkDeployed(
	url: string,
	runner: Runner,
	commit: string | undefined,
): Promise<boolean> {
	const { origin } = new URL(url);
	console.log(`Checking the build deployed at ${origin}...`);
	const response = await fetch(origin);
	const html = await response.text();
	const served = response.headers.get('Content-Security-Policy');
	const problem = servedPolicyProblem(served, DISCORD_CSP_HEADER);
	if (problem !== undefined) {
		console.error(`\nThe CSP check failed. ${problem}`);
		return false;
	}
	console.log(`It's served under Discord's CSP: ${DISCORD_CSP_HEADER}`);
	if (!judgeTags(html)) return false;
	if (!judgeBuild(await fetchEntry(origin, html), { commit })) return false;
	// A deployed build doesn't serve its manifest, so which files are the 3D plaza's isn't known.
	return judgeLoads(origin, runner, undefined);
}

/** Says whether the page, as it's served, carries the tags a room link's preview is written into. */
function judgeTags(html: string): boolean {
	const problems = previewTagProblems(html);
	if (problems.length > 0) {
		console.error(`\nThe CSP check failed. ${problems.join(' ')}`);
		return false;
	}
	console.log("Its page carries the tags a room link's preview is written into.\n");
	return true;
}

/** The code of the entry the page names, from the page's origin, or undefined where there's none. */
async function fetchEntry(origin: string, html: string): Promise<string | undefined> {
	const script = entryScript(html);
	if (script === undefined) return undefined;
	const response = await fetch(new URL(script, origin));
	return response.ok ? response.text() : undefined;
}

/** Says which build the entry's code names, and whether it's the one `expected`. */
function judgeBuild(code: string | undefined, expected: ExpectedBuild): boolean {
	const found = code === undefined ? undefined : namedBuild(code);
	const problem = buildProblem(found, expected);
	if (problem !== undefined) {
		console.error(`\nThe CSP check failed. ${problem}`);
		return false;
	}
	console.log(
		found
			? `Its entry names version ${found.version}, commit ${found.commit}.\n`
			: 'Its entry names no version and commit.\n',
	);
	return true;
}

/**
 * Opens the page once per load, and prints what each one reported and the verdict. `plazaFiles`
 * are the 3D plaza's, where they're known.
 */
async function judgeLoads(
	origin: string,
	{ browser, channel }: Runner,
	plazaFiles: readonly string[] | undefined,
): Promise<boolean> {
	if (browser === 'webkit') {
		console.log(
			"In WebKit, a stand-in for Safari: it can't be told to draw on the CPU, so the 3D plaza's tier and the notice aren't judged.\n",
		);
	}
	const reports = await runLoads(origin, LOADS, {
		firstScreen: FIRST_SCREEN,
		plaza: PLAZA_SHOWN,
		notice: SOFTWARE_NOTICE,
		tier: PLAZA_TIER,
		plazaFiles,
		browser,
		channel,
	});
	for (const report of reports) for (const line of formatLoad(report)) console.log(line);
	const ok = reports.every(passed);
	if (ok) console.log(`\n${formatVerdict(reports)}`);
	else console.error(`\nThe CSP check failed. ${formatVerdict(reports)}`);
	return ok;
}

main().then(
	(ok) => {
		if (!ok) process.exitCode = 1;
	},
	(error: unknown) => {
		console.error(error);
		process.exitCode = 1;
	},
);
