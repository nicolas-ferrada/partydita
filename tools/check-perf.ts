// The performance check: builds the client, serves it under Discord's CSP as a host would, and
// measures it in headless Chromium: cold loads on a throttled phone and on a desktop, the plaza's
// frames with 30 avatars in it, in its box over a sheet and at a game, there too on a slowed phone
// with and without stunts playing on six of them, in the plaza on a slowed phone on Medium with
// and without the ball kicked through them, and on a computer in the plaza and in its column at a
// game, the long tasks as each chunk mounts, as a sheet boxes the plaza and as a game ends, and the
// memory before and after a soak. It reports the times against their budgets, and fails only on a
// leak.
// With --gpu, the 3D plaza draws on the machine's graphics card rather than on the CPU, with
// --leak, the page leaks on purpose during the soak, to see the check fail, and with --date, such as
// 2026-12-31T22:00, the test build's plaza dresses for that day and hour's season.
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Browser } from 'playwright-core';
import { DISCORD_CSP_HEADER } from './csp/policy.ts';
import { serve, type StaticServer } from './csp/serve.ts';
import { GAMES } from './perf/games.ts';
import { runLoad, type LoadResult } from './perf/load.ts';
import { bonkThePlayer, kickTheBall, kickThroughTheCrowd } from './perf/ball.ts';
import { inFriends, MENUS } from './perf/menus.ts';
import { CHUNK_CPU, DESKTOP, LOAD_PROFILES, PHONE } from './perf/profiles.ts';
import {
	formatBudgets,
	formatFrames,
	formatLoads,
	formatMemory,
	formatTasks,
	judgeBudgets,
	leaks,
	loadTasks,
	type FramesRow,
	type TasksRow,
} from './perf/report.ts';
import {
	breakPinata,
	endGame,
	leak,
	measureMemory,
	openSession,
	PLAZA_DRAWN,
	PLAZA_HOST,
	sitDown,
	slowDown,
	standUp,
	startGame,
	tasksOf,
	timeFrames,
} from './perf/session.ts';
import { longTaskStats, type Memory } from './perf/stats.ts';
import { readBuild } from './size/build.ts';

const root = resolve(import.meta.dirname, '..');

// The 3D plaza drawn on the CPU with SwiftShader, as the CSP check draws it, so that the numbers
// don't depend on the machine's graphics card, and the check runs where there's none, as in CI.
const ON_THE_CPU = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
// On the machine's graphics card, which headless Chromium otherwise leaves alone. Direct3D 11 on
// Windows, and the platform's default elsewhere.
const ON_THE_GPU = [
	'--enable-gpu',
	'--ignore-gpu-blocklist',
	...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
];

/** The first screen's button: the entry's own, enabled. */
const FIRST_BUTTON = '.entry .accept button:not([disabled])';

/** How long the plaza settles before its frames count, and how long they're counted. */
const SETTLE_MS = 5_000;
const FRAMES_MS = 10_000;

/**
 * The local walkers the test build strolls here, whatever its own setting asks: with the room's 12,
 * the 30 avatars the plaza's budget is checked at.
 */
const WALKERS = 18;

/**
 * The stunts the test build's plaza plays itself while its frames are measured with them, each in
 * turn on six of its characters, as its address names them: every one.
 */
const STUNTS = 'all';

/** How many times the soak repeats each thing. */
const SITS = 20;
const ROUNDS = 5;

async function main(): Promise<boolean> {
	const { values } = parseArgs({
		options: {
			channel: { type: 'string' },
			gpu: { type: 'boolean', default: false },
			leak: { type: 'boolean', default: false },
			date: { type: 'string' },
		},
	});
	console.log('Building the client, for production and as the test build...');
	const production = readBuild(root);
	const test = readBuild(root, 'test', { VITE_PLAZA_TEST_WALKERS: String(WALKERS) });
	const servers: StaticServer[] = [];
	let browser: Browser | undefined;
	try {
		const [live, testing] = await Promise.all([
			serve(production.files, DISCORD_CSP_HEADER, { brotli: true }),
			serve(test.files, DISCORD_CSP_HEADER, { brotli: true }),
		]);
		servers.push(live, testing);
		browser = await chromium
			.launch({
				args: values.gpu ? ON_THE_GPU : ON_THE_CPU,
				...(values.channel ? { channel: values.channel } : {}),
			})
			.catch((error: unknown) => {
				throw new Error(
					"The browser didn't start. Install Playwright's Chromium with `npx playwright-core install --only-shell chromium`, or use an installed Chrome with `npm run check:perf -- --channel=chrome`.",
					{ cause: error },
				);
			});
		console.log(
			`Serving them under Discord's CSP, compressed, with the 3D plaza drawn on the ${values.gpu ? "machine's graphics card" : 'CPU'}${values.date === undefined ? '' : `, the test build's dressed for ${values.date}`}.\n`,
		);
		return await measure(browser, live.url, testing.url, values.leak, values.date);
	} finally {
		await browser?.close();
		await Promise.all(servers.map((server) => server.close()));
	}
}

async function measure(
	browser: Browser,
	live: string,
	testing: string,
	leakOn: boolean,
	date: string | undefined,
): Promise<boolean> {
	const loads: (LoadResult & { budgeted: boolean })[] = [];
	for (const profile of LOAD_PROFILES) {
		const result = await runLoad(
			browser,
			`${live}/`,
			profile,
			{ firstScreen: 'h1', firstButton: FIRST_BUTTON, plaza: PLAZA_DRAWN },
			PLAZA_HOST,
		);
		loads.push({ ...result, budgeted: profile.budgeted });
	}
	print(formatLoads(loads));

	// The API's calls the faked server had no answer for, which the app may have needed.
	const unanswered = new Set<string>();
	const frames = await framesOf(browser, testing, unanswered, date);
	const stunts = await stuntFramesOf(browser, testing, unanswered, date);
	const ball = await ballFramesOf(browser, testing, unanswered, date);
	print(
		formatFrames(
			`The test build's plaza on a phone, 30 avatars: the room's 12 and ${WALKERS} walkers:`,
			[...frames, ...stunts, ...ball],
		),
	);
	const computer = await computerFramesOf(browser, testing, unanswered, date);
	print(
		formatFrames(
			`The test build's plaza on a computer, at 1280×720 on Medium, 30 avatars: the room's 12 and ${WALKERS} walkers:`,
			computer,
		),
	);

	const soak = await soakOf(browser, testing, leakOn, unanswered, date);
	// The slowed phone's load, split at its first screen, then every chunk the soak mounted.
	const phone = loads.find(({ budgeted }) => budgeted);
	const atLoad = phone && loadTasks(phone);
	const chunks: TasksRow[] = [
		...(atLoad
			? [
					{ name: 'The entry, to its first screen', stats: atLoad.entry },
					{ name: 'The plaza, as it loads and draws', stats: atLoad.plaza },
				]
			: []),
		...soak.chunks,
	];
	print(
		formatTasks(
			`Long tasks as each chunk loads and mounts, on a phone ${CHUNK_CPU}x slower:`,
			chunks,
		),
	);
	print(
		formatMemory(
			`Memory after garbage collection, before and after the soak: sitting down and standing up ${SITS} times, each game started and ended through its podium ${ROUNDS} times, each menu opened and closed ${ROUNDS} times, the piñata broken ${ROUNDS} times, and the ball rolled from a kick ${ROUNDS} times${leakOn ? ', leaking on purpose' : ''}:`,
			soak.before,
			soak.after,
		),
	);
	print(formatBudgets(judgeBudgets(loads, soak.chunks)));

	if (unanswered.size > 0) {
		print([
			`The faked server had no answer for ${[...unanswered].join(', ')}: what the app asked it for didn't show.`,
		]);
	}

	const found = leaks(soak.before, soak.after);
	if (found.length > 0) {
		console.error(`\nThe performance check failed: a leak.\n${found.join('\n')}`);
		return false;
	}
	console.log('\nNo leak: the memory came back after the soak.');
	return true;
}

function print(lines: readonly string[]): void {
	console.log(`${lines.join('\n')}\n`);
}

/**
 * The plaza's frames on a phone: in the plaza view, in its box over Friends, which frames the
 * table, and at the table in a game.
 */
async function framesOf(
	browser: Browser,
	origin: string,
	unanswered: Set<string>,
	date: string | undefined,
): Promise<FramesRow[]> {
	const session = await openSession(browser, origin, { device: PHONE, date });
	try {
		await session.page.waitForTimeout(SETTLE_MS);
		const plaza = await timeFrames(session.page, FRAMES_MS);
		let boxed: Awaited<ReturnType<typeof timeFrames>> | undefined;
		await inFriends(session.page, async () => {
			await session.page.waitForTimeout(SETTLE_MS);
			boxed = await timeFrames(session.page, FRAMES_MS);
		});
		await startGame(session, 'impostor');
		await session.page.waitForTimeout(SETTLE_MS);
		const table = await timeFrames(session.page, FRAMES_MS);
		// Slowed as the chunks' mounts are timed, as a low-end phone's processor runs.
		await slowDown(session, CHUNK_CPU);
		await session.page.waitForTimeout(SETTLE_MS);
		const slowed = await timeFrames(session.page, FRAMES_MS);
		return [
			{ name: 'In the plaza', ...plaza },
			...(boxed ? [{ name: 'In its box, over Friends', ...boxed }] : []),
			{ name: 'At the table, in a game', ...table },
			{ name: `At the table, in a game, CPU ${CHUNK_CPU}x slower`, ...slowed },
		];
	} finally {
		for (const path of session.room.unanswered) unanswered.add(path);
		await session.close();
	}
}

/**
 * The plaza's frames on a slowed phone at the table in a game, as the slowed row before, while its
 * stunts play, each in turn on six of the characters there, seated and standing.
 */
async function stuntFramesOf(
	browser: Browser,
	origin: string,
	unanswered: Set<string>,
	date: string | undefined,
): Promise<FramesRow[]> {
	const session = await openSession(browser, origin, { device: PHONE, date, stunts: STUNTS });
	try {
		await startGame(session, 'impostor');
		await slowDown(session, CHUNK_CPU);
		await session.page.waitForTimeout(SETTLE_MS);
		const stunts = await timeFrames(session.page, FRAMES_MS);
		return [
			{
				name: `At the table, in a game, CPU ${CHUNK_CPU}x slower, stunts on six`,
				...stunts,
			},
		];
	} finally {
		for (const path of session.room.unanswered) unanswered.add(path);
		await session.close();
	}
}

/**
 * The plaza's frames on a slowed phone in the plaza view, and as the room kicks the ball through the
 * bots and walkers strolling there a second apart, each tested against every character at each of
 * the ball's steps, and whoever it rolls into dizzy. With the graphics setting held at Medium, as
 * the soak holds it: the whole plaza view on a slowed phone drawn on the CPU would otherwise hide
 * the plaza for being too slow, and leave the two rows nothing to compare.
 */
async function ballFramesOf(
	browser: Browser,
	origin: string,
	unanswered: Set<string>,
	date: string | undefined,
): Promise<FramesRow[]> {
	const session = await openSession(browser, origin, { device: PHONE, graphics: 'medium', date });
	try {
		await slowDown(session, CHUNK_CPU);
		await session.page.waitForTimeout(SETTLE_MS);
		const plaza = await timeFrames(session.page, FRAMES_MS);
		const [kicked, dizzy] = await Promise.all([
			timeFrames(session.page, FRAMES_MS),
			kickThroughTheCrowd(session, FRAMES_MS),
		]);
		return [
			{ name: `In the plaza on Medium, CPU ${CHUNK_CPU}x slower`, ...plaza },
			{
				name: `In the plaza on Medium, CPU ${CHUNK_CPU}x slower, the ball kicked through the crowd, ${dizzy}+ dizzy`,
				...kicked,
			},
		];
	} finally {
		for (const path of session.room.unanswered) unanswered.add(path);
		await session.close();
	}
}

/**
 * The plaza's frames on a computer: in the plaza view, and in its column at the table in a game,
 * beside the game's panel. With the graphics setting held at Medium, as the soak holds it: drawn on
 * the CPU, a computer's whole screen at its frame cap would hide the plaza for being too slow.
 */
async function computerFramesOf(
	browser: Browser,
	origin: string,
	unanswered: Set<string>,
	date: string | undefined,
): Promise<FramesRow[]> {
	const session = await openSession(browser, origin, { device: DESKTOP, graphics: 'medium', date });
	try {
		await session.page.waitForTimeout(SETTLE_MS);
		const plaza = await timeFrames(session.page, FRAMES_MS);
		await startGame(session, 'impostor');
		await session.page.waitForTimeout(SETTLE_MS);
		const column = await timeFrames(session.page, FRAMES_MS);
		return [
			{ name: 'In the plaza', ...plaza },
			{ name: 'In its column, at the table in a game', ...column },
		];
	} finally {
		for (const path of session.room.unanswered) unanswered.add(path);
		await session.close();
	}
}

/**
 * The soak, on a phone with the graphics setting held at Medium: the plaza's programs don't change
 * with a tier the governor moves to, and the plaza never hides itself for being too slow, as the
 * low tier can on a slow machine drawing on the CPU. First every chunk's mount, timed on a slowed phone,
 * and everything once, so that what loads once is in; then the memory before; then the soak, and
 * the memory after.
 */
async function soakOf(
	browser: Browser,
	origin: string,
	leakOn: boolean,
	unanswered: Set<string>,
	date: string | undefined,
): Promise<{ chunks: TasksRow[]; before: Memory; after: Memory }> {
	const session = await openSession(browser, origin, { device: PHONE, graphics: 'medium', date });
	try {
		const chunks: TasksRow[] = [];
		const timed = async (name: string, step: () => Promise<void>): Promise<void> => {
			chunks.push({ name, stats: longTaskStats(await tasksOf(session, step)) });
		};
		// While the player still stands where they came in: the soak's kicks may make anyone dizzy.
		await bonkThePlayer(session);
		await slowDown(session, CHUNK_CPU);
		// No chunk of its own: the sheet over the plaza, which shrinks the plaza into its box and the
		// camera onto the table, and grows them back as it closes.
		await timed('Friends, boxing the plaza', async () => {
			const friends = MENUS.find(({ name }) => name === 'Friends');
			await friends?.run(session.page);
		});
		await timed('Your profile', async () => {
			const profile = MENUS.find(({ name }) => name === 'Your profile');
			await profile?.run(session.page);
		});
		for (const game of Object.keys(GAMES)) {
			await timed(`Game: ${game}`, () => startGame(session, game));
			await timed(`Game: ${game}, its end`, () => endGame(session, game));
		}
		await slowDown(session, 1);
		await standUp(session);
		await sitDown(session);
		await standUp(session);
		for (const menu of MENUS) await menu.run(session.page);
		await kickTheBall(session);
		await breakPinata(session);

		const before = await measureMemory(session);
		const step = async (run: () => Promise<void>): Promise<void> => {
			await run();
			if (leakOn) await leak(session);
		};
		for (let i = 0; i < SITS; i++) {
			await step(() => sitDown(session));
			await step(() => standUp(session));
		}
		await sitDown(session);
		for (let i = 0; i < ROUNDS; i++) {
			for (const game of Object.keys(GAMES)) {
				await step(() => startGame(session, game));
				await step(() => endGame(session, game));
			}
		}
		await standUp(session);
		for (let i = 0; i < ROUNDS; i++) {
			for (const menu of MENUS) await step(() => menu.run(session.page));
			await step(() => kickTheBall(session));
			await step(() => breakPinata(session));
		}
		const after = await measureMemory(session);
		return { chunks, before, after };
	} finally {
		for (const path of session.room.unanswered) unanswered.add(path);
		await session.close();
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
