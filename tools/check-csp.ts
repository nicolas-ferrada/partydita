// The CSP check: fails if the client's build, served under Discord's CSP, reports a violation, a
// console error or an uncaught exception in headless Chromium, or doesn't show its first screen and
// its plaza: the 3D plaza's first frame, drawn on the CPU, on the low tier and with the notice on
// drawing without the graphics card, or with WebGL2 off, the 2D plaza, with none of the 3D one's
// files requested. At an OBS link whose key is made up, the stream page must say the link no longer
// works, with no plaza and none of its files.
// With --url, it opens a deployed build instead, which must be served under Discord's CSP too.
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runLoads, type Load } from './csp/browser.ts';
import { DISCORD_CSP_HEADER } from './csp/policy.ts';
import { serve, type ApiAnswer } from './csp/serve.ts';
import { servedPolicyProblem } from './csp/served.ts';
import { formatLoad, formatVerdict, passed } from './csp/verdict.ts';
import { readBuild } from './size/build.ts';
import { PAGE, PLAZA } from './size/client.ts';
import { entryFiles, lazyFiles } from './size/entry.ts';

// An element of the app's first screen: a load has rendered once it's visible.
const FIRST_SCREEN = 'h1';
// The plaza's host says how the plaza is going: drawn once the 3D plaza has drawn its first frame,
// or 2d once the 2D plaza shows.
const PLAZA_SHOWN = { '3d': '[data-plaza="drawn"]', '2d': '[data-plaza="2d"]' };
// The notice on drawing without the graphics card.
const SOFTWARE_NOTICE = '[data-notice="software"]';
// The 3D plaza's canvas, which says the tier it draws at.
const PLAZA_TIER = '[data-plaza] canvas[data-tier]';

// The 3D plaza drawn on the CPU with SwiftShader, as without a graphics card, so that it starts on
// the low tier and shows the notice whatever the machine has: an installed Chrome would draw on
// its graphics card otherwise. Chrome takes SwiftShader for WebGL only when told it's safe to.
const ON_THE_CPU = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

// Discord opens an Activity with query parameters of its own. The names are Discord's, the values
// made up: the app must start whatever they are.
const DISCORD_MOBILE = new URLSearchParams({
	frame_id: 'csp-check-frame',
	instance_id: 'csp-check-instance',
	platform: 'mobile',
});

// The stream page's ask, as the API's contract names it, and its answer to a key it doesn't know.
const OBS_TICKET = '/api/obs/ticket';
const BAD_LINK: ApiAnswer = { status: 404, body: { error: 'bad_link' } };

// Shaped as the API's keys are, and made up: no stream screen has it.
const MADE_UP_KEY = 'csp-check-made-up-link';

const PHONE = {
	viewport: { width: 390, height: 844 },
	deviceScaleFactor: 3,
	isMobile: true,
	hasTouch: true,
};

const LOADS: readonly Load[] = [
	{
		name: 'Desktop browser (1280x720)',
		path: '/',
		device: { viewport: { width: 1280, height: 720 } },
		plaza: '3d',
		software: true,
		browserArgs: ON_THE_CPU,
	},
	{
		name: "Phone in Discord (390x844, DPR 3, touch, Discord's query)",
		path: `/?${DISCORD_MOBILE}`,
		device: PHONE,
		plaza: '3d',
		software: true,
		browserArgs: ON_THE_CPU,
	},
	// WebGL2 alone is turned off, as on a device with only the first WebGL: the 3D plaza needs the
	// second.
	{
		name: "Phone in Discord without WebGL2 (390x844, DPR 3, touch, Discord's query)",
		path: `/?${DISCORD_MOBILE}`,
		device: PHONE,
		plaza: '2d',
		software: false,
		browserArgs: ['--disable-webgl2'],
	},
	// The link OBS opens, in Spanish, with the size of a source dragged onto a 1080p canvas. The API
	// refuses the made-up key, which the console reports as any failed load.
	{
		name: 'Stream page in OBS (1920x1080), its key made up',
		path: `/?layer-name=Partydita#${new URLSearchParams({ obs: MADE_UP_KEY, lang: 'es' })}`,
		device: { viewport: { width: 1920, height: 1080 } },
		plaza: 'none',
		firstScreen: '[data-stream="bad_link"]',
		refused: [OBS_TICKET],
		software: false,
	},
];

async function main(): Promise<boolean> {
	const { values } = parseArgs({
		options: { channel: { type: 'string' }, url: { type: 'string' } },
	});
	return values.url === undefined
		? checkBuild(values.channel)
		: checkDeployed(values.url, values.channel);
}

/** Builds the client and serves it on a local port, under Discord's CSP. */
async function checkBuild(channel: string | undefined): Promise<boolean> {
	console.log('Building the client...');
	const { manifest, files } = readBuild(resolve(import.meta.dirname, '..'));
	const plazaFiles = lazyFiles(manifest, PLAZA, entryFiles(manifest, PAGE));
	// The stream page asks the API where to go, and is refused as the API refuses a made-up key.
	const server = await serve(files, DISCORD_CSP_HEADER, { [OBS_TICKET]: BAD_LINK });
	try {
		console.log(`Serving it under Discord's CSP: ${DISCORD_CSP_HEADER}\n`);
		return await judgeLoads(server.url, channel, plazaFiles);
	} finally {
		await server.close();
	}
}

/** Opens a deployed build at its own origin, once its page is found to come with Discord's CSP. */
async function checkDeployed(url: string, channel: string | undefined): Promise<boolean> {
	const { origin } = new URL(url);
	console.log(`Checking the build deployed at ${origin}...`);
	const response = await fetch(origin);
	// Only the headers matter here: the loads fetch the page themselves.
	await response.body?.cancel();
	const served = response.headers.get('Content-Security-Policy');
	const problem = servedPolicyProblem(served, DISCORD_CSP_HEADER);
	if (problem !== undefined) {
		console.error(`\nThe CSP check failed. ${problem}`);
		return false;
	}
	console.log(`It's served under Discord's CSP: ${DISCORD_CSP_HEADER}\n`);
	// A deployed build doesn't serve its manifest, so which files are the 3D plaza's isn't known.
	return judgeLoads(origin, channel, undefined);
}

/**
 * Opens the page once per load, and prints what each one reported and the verdict. `plazaFiles`
 * are the 3D plaza's, where they're known.
 */
async function judgeLoads(
	origin: string,
	channel: string | undefined,
	plazaFiles: readonly string[] | undefined,
): Promise<boolean> {
	const reports = await runLoads(origin, LOADS, {
		firstScreen: FIRST_SCREEN,
		plaza: PLAZA_SHOWN,
		notice: SOFTWARE_NOTICE,
		tier: PLAZA_TIER,
		plazaFiles,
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
