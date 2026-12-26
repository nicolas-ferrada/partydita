// The iPhones' check: builds the client, serves it under Discord's CSP as the CSP check does, and
// opens ¡Cambio!, alone and as a round of the Zapping, with nine at the table, at the size Safari
// leaves the page on each of the iPhones most in use, held upright. It fails where the square it's
// played on isn't in the middle of the page with the players' faces under it, where the page cuts
// either, or where the square is smaller than the side recorded for that iPhone (iphones/sizes.ts).
// It runs in Playwright's WebKit, a stand-in for Safari, which doesn't replace a real iPhone.
// --shots <folder> saves a screenshot of each there.
import { mkdir } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { loadStates } from './a11y/load.ts';
import { DISCORD_CSP_HEADER } from './csp/policy.ts';
import { serve } from './csp/serve.ts';
import { measureLooks, type Look } from './iphones/measure.ts';
import { IPHONES, SCREENS, type Screen } from './iphones/sizes.ts';
import { problemsOf, shareOf } from './iphones/verdict.ts';
import { readBuild } from './size/build.ts';

const ROOT = resolve(import.meta.dirname, '..');

async function main(): Promise<boolean> {
	const { values } = parseArgs({ options: { shots: { type: 'string' } } });
	const shots = values.shots && resolve(values.shots);
	if (shots) await mkdir(shots, { recursive: true });
	const states = await loadStates(Object.values(SCREENS));
	const looks = (Object.keys(SCREENS) as Screen[]).flatMap((screen): Look[] => {
		const state = states.find(({ name }) => name === SCREENS[screen]);
		if (state === undefined) throw new Error(`No state is named ${SCREENS[screen]}.`);
		return IPHONES.map((iphone) => ({ iphone, screen, state }));
	});
	console.log('Building the client...');
	const { files } = readBuild(ROOT);
	const server = await serve(files, DISCORD_CSP_HEADER);
	try {
		console.log(`Opening ${looks.length} screens in WebKit, under Discord's CSP.\n`);
		const started = performance.now();
		const stages = await measureLooks(server.url, looks, {
			// Each page draws its plaza on the processor: a few at once.
			workers: Math.max(1, Math.min(6, Math.floor(availableParallelism() / 2))),
			shots,
		});
		let failed = 0;
		looks.forEach(({ iphone, screen }, i) => {
			const stage = stages[i]!;
			const problems = problemsOf(stage, iphone.square[screen]);
			if (problems.length > 0) failed += 1;
			const size = `${iphone.width}x${iphone.height}`;
			const side = `${Math.round(stage.square.width)} px, ${shareOf(stage)} %`;
			const line = `${screen.padEnd(8)} ${size.padEnd(8)} ${iphone.name.padEnd(37)} ${side}`;
			console.log(problems.length === 0 ? line : `${line}  ← ${problems.join(', ')}`);
		});
		console.log(`\nIn ${Math.round((performance.now() - started) / 1000)} s.`);
		if (failed > 0) console.error(`\nThe iPhones' check failed on ${failed} screens.`);
		return failed === 0;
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
