// The CSP check: fails if the client's build, served under Discord's CSP, reports a violation, a
// console error or an uncaught exception in headless Chromium, or doesn't show its first screen.
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runLoads, type Load } from './csp/browser.ts';
import { DISCORD_CSP_HEADER } from './csp/policy.ts';
import { serve } from './csp/serve.ts';
import { formatLoad, formatVerdict, passed } from './csp/verdict.ts';
import { readBuild } from './size/build.ts';

// An element of the app's first screen: a load has rendered once it's visible.
const FIRST_SCREEN = 'h1';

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
	const { values } = parseArgs({ options: { channel: { type: 'string' } } });
	console.log('Building the client...');
	const { files } = readBuild(resolve(import.meta.dirname, '..'));
	const server = await serve(files, DISCORD_CSP_HEADER);
	try {
		console.log(`Serving it under Discord's CSP: ${DISCORD_CSP_HEADER}\n`);
		const reports = await runLoads(server.url, LOADS, {
			firstScreen: FIRST_SCREEN,
			channel: values.channel,
		});
		for (const report of reports) for (const line of formatLoad(report)) console.log(line);
		const ok = reports.every(passed);
		if (ok) console.log(`\n${formatVerdict(reports)}`);
		else console.error(`\nThe CSP check failed. ${formatVerdict(reports)}`);
		return ok;
	} finally {
		await server.close();
	}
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
