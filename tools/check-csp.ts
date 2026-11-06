// The CSP check: fails if the client's build, served under Discord's CSP, reports a violation, a
// console error or an uncaught exception in headless Chromium, or doesn't show its first screen and
// draw the plaza's first frame.
// With --url, it opens a deployed build instead, which must be served under Discord's CSP too.
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runLoads, type Load } from './csp/browser.ts';
import { DISCORD_CSP_HEADER } from './csp/policy.ts';
import { serve } from './csp/serve.ts';
import { servedPolicyProblem } from './csp/served.ts';
import { formatLoad, formatVerdict, passed } from './csp/verdict.ts';
import { readBuild } from './size/build.ts';

// An element of the app's first screen: a load has rendered once it's visible.
const FIRST_SCREEN = 'h1';
// The plaza's host says how the plaza is going: drawn once it has drawn its first frame, or failed.
const PLAZA = { drawn: '[data-plaza="drawn"]', failed: '[data-plaza="failed"]' };

// Discord opens an Activity with query parameters of its own. The names are Discord's, the values
// made up: the app must start whatever they are.
const DISCORD_MOBILE = new URLSearchParams({
	frame_id: 'csp-check-frame',
	instance_id: 'csp-check-instance',
	platform: 'mobile',
});

const LOADS: readonly Load[] = [
	{
		name: 'Desktop browser (1280x720)',
		path: '/',
		device: { viewport: { width: 1280, height: 720 } },
	},
	{
		name: "Phone in Discord (390x844, DPR 3, touch, Discord's query)",
		path: `/?${DISCORD_MOBILE}`,
		device: {
			viewport: { width: 390, height: 844 },
			deviceScaleFactor: 3,
			isMobile: true,
			hasTouch: true,
		},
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
	const { files } = readBuild(resolve(import.meta.dirname, '..'));
	const server = await serve(files, DISCORD_CSP_HEADER);
	try {
		console.log(`Serving it under Discord's CSP: ${DISCORD_CSP_HEADER}\n`);
		return await judgeLoads(server.url, channel);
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
	return judgeLoads(origin, channel);
}

/** Opens the page once per load, and prints what each one reported and the verdict. */
async function judgeLoads(origin: string, channel: string | undefined): Promise<boolean> {
	const reports = await runLoads(origin, LOADS, {
		firstScreen: FIRST_SCREEN,
		plaza: PLAZA,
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
