// A session in the faked room, as the check drives it like a player would, by the keyboard: sitting
// at the table and standing up, and every game, and what the check reads of it as it goes: the
// plaza's frames, the long tasks and the memory. The controls are found by their English names and
// the app's marks, and pressed with Enter, which no overlay can take, as a tap could.
import type { Browser, BrowserContextOptions, CDPSession, Page } from 'playwright-core';
import { PLAZA_DATE_PARAM } from '../../apps/client/src/plazaDate.ts';
import { PLAZA_STUNTS_PARAM } from '../../apps/client/src/plazaStunts.ts';
import { GAME_OVERS, GAMES } from './games.ts';
import {
	hideGamepads,
	leakOnPurpose,
	readTimings,
	readWebGL,
	startFrames,
	startProbe,
	stopFrames,
	type LongTask,
} from './probe.ts';
import { fakeRoom, ROOM_PATH, sessionToken, type FakeRoom } from './room.ts';
import { frameStats, tasksBetween, type FrameStats, type Memory } from './stats.ts';

/** The plaza's host, which says how the plaza is going and holds its canvas. */
export const PLAZA_HOST = '[data-plaza]';
/** There once the 3D plaza has drawn its first frame. */
export const PLAZA_DRAWN = '[data-plaza="drawn"]';
/** The 3D plaza's canvas, which says the tier it draws at. */
const TIER = '[data-plaza] canvas[data-tier]';
/** The table, open while the player is at it. */
const TABLE = '.table.open';
/** What a game mounts at the table. */
const GAME = '.table.open .stage > *';
/** A game's end's podium, as game-kit's end stands it. */
const PODIUM = '.table.open .stage .podium';
/** How long a game's end shows: its podium has risen by then. */
const END_MS = 1_000;

/** The longest a step may take, generous for a slow machine drawing on the CPU. */
export const TIMEOUT_MS = 60_000;
/** A step's own work is over a moment after it shows: its long tasks count until then. */
const SETTLE_MS = 1_000;
/** The camera's move between the plaza and the table, which plays out before the next step. */
const MOVE_MS = 800;

export interface Session {
	readonly page: Page;
	readonly cdp: CDPSession;
	readonly room: FakeRoom;
	close(): Promise<void>;
}

export interface SessionOptions {
	readonly device: BrowserContextOptions;
	/** The graphics setting the device has saved, or none for automatic. */
	readonly graphics?: string;
	/**
	 * The day and hour the plaza dresses for the season by, such as `2026-12-31T22:00`, as the test
	 * build's address sets it, or the machine's own when left out.
	 */
	readonly date?: string | undefined;
	/**
	 * The stunts the test build's plaza plays itself, each in turn on six of its characters, as its
	 * address names them, such as `all`. None when left out.
	 */
	readonly stunts?: string;
	/**
	 * A room another session opened, to come into it too, as its other person: the room passes the
	 * walks and plaza moments of each to the other.
	 */
	readonly joining?: FakeRoom;
}

/**
 * Opens the room's page signed in, on `device`, with the server faked, once the 3D plaza has drawn:
 * as the room's host, or as its other person in a room another session opened.
 */
export async function openSession(
	browser: Browser,
	origin: string,
	{ device, graphics, date, stunts, joining }: SessionOptions,
): Promise<Session> {
	const context = await browser.newContext(device);
	try {
		await context.addInitScript(hideGamepads);
		await context.addInitScript(startProbe, { milestones: {}, plazaHost: PLAZA_HOST });
		await context.addInitScript(
			({ token, graphics }) => {
				const { localStorage } = globalThis as unknown as {
					localStorage: { setItem(key: string, value: string): void };
				};
				// The app's own keys: the session, and the graphics setting (`graphics.ts`).
				localStorage.setItem('partydita:session', token);
				if (graphics !== null) localStorage.setItem('partydita.graphics', graphics);
			},
			{ token: sessionToken(Date.now(), joining ? 1 : 0), graphics: graphics ?? null },
		);
		const room = joining ?? fakeRoom();
		await room.install(context, joining ? 1 : 0);
		const page = await context.newPage();
		const cdp = await context.newCDPSession(page);
		const dated = date === undefined ? '' : `&${PLAZA_DATE_PARAM}=${encodeURIComponent(date)}`;
		const shown =
			stunts === undefined ? '' : `&${PLAZA_STUNTS_PARAM}=${encodeURIComponent(stunts)}`;
		await page.goto(new URL(`${ROOM_PATH}${dated}${shown}`, origin).href);
		await page.locator(PLAZA_DRAWN).waitFor({ state: 'attached', timeout: TIMEOUT_MS });
		return { page, cdp, room, close: () => context.close() };
	} catch (error) {
		await context.close();
		throw error;
	}
}

/** The plaza's frames over `ms`, and the tier it drew at as they ended. */
export async function timeFrames(
	page: Page,
	ms: number,
): Promise<{ stats: FrameStats; tier: string | null }> {
	await page.evaluate(startFrames);
	await page.waitForTimeout(ms);
	const stats = frameStats(await page.evaluate(stopFrames));
	const tier =
		(await page.locator(TIER).count()) > 0
			? await page.locator(TIER).getAttribute('data-tier')
			: null;
	return { stats, tier };
}

/** Starts `game` in the room, and waits until its screen shows at the table. */
export async function startGame({ page, room }: Session, game: string): Promise<void> {
	const build = GAMES[game];
	if (!build) throw new Error(`No game ${game}`);
	room.start(build);
	await page.locator(GAME).first().waitFor({ state: 'visible', timeout: TIMEOUT_MS });
}

/**
 * Ends `game` through its end, as the room does: its podium, until it has risen, then back to the
 * lobby, its confetti cut short, until its screen is gone. The player stays at the table.
 */
export async function endGame({ page, room }: Session, game: string): Promise<void> {
	const build = GAME_OVERS[game];
	if (!build) throw new Error(`No game ${game}`);
	room.start(build);
	await page.locator(PODIUM).first().waitFor({ state: 'visible', timeout: TIMEOUT_MS });
	await page.waitForTimeout(END_MS);
	room.end();
	await page.locator(GAME).first().waitFor({ state: 'detached', timeout: TIMEOUT_MS });
}

/** From the table back to the plaza, once Play offers it again. */
export async function standUp({ page }: Session): Promise<void> {
	await page.locator(TABLE).getByRole('button', { name: 'Back to the plaza' }).press('Enter');
	await page.locator(TABLE).waitFor({ state: 'detached', timeout: TIMEOUT_MS });
	await sitButton(page).waitFor({ state: 'visible', timeout: TIMEOUT_MS });
	await page.waitForTimeout(MOVE_MS);
}

/** The piñata as the 3D plaza draws it: its count, or down (`Plaza`'s canvas says it). */
const PINATA = '[data-plaza] canvas[data-pinata]';
/** A swing's pace, slow enough that the page draws each hit. */
const SWING_MS = 150;
/** How long a break's candy and confetti last, and a little more. */
const BURST_MS = 5_500;

/**
 * The room's other person breaks the piñata, hit by hit, while every page draws it; then the candy
 * and the confetti fall, and the next one hangs. Once it hangs again, whole.
 */
export async function breakPinata({ page, room }: Session): Promise<void> {
	const drawn = page.locator(PINATA);
	await drawn.waitFor({ state: 'attached', timeout: TIMEOUT_MS });
	const shows = async (what: (count: string) => boolean, waiting: string): Promise<void> => {
		const end = Date.now() + TIMEOUT_MS;
		while (!what((await drawn.getAttribute('data-pinata')) ?? '')) {
			if (Date.now() > end) throw new Error(`Timed out waiting for ${waiting}`);
			await page.waitForTimeout(50);
		}
	};
	await shows((count) => count.startsWith('0/'), 'a whole piñata');
	while (!room.hitPinata()) await page.waitForTimeout(SWING_MS);
	await shows((count) => count === 'down', 'the piñata to break');
	await page.waitForTimeout(BURST_MS);
	await shows((count) => count.startsWith('0/'), 'the next piñata');
}

/** From the plaza to a seat at the table, by Play. */
export async function sitDown({ page }: Session): Promise<void> {
	await sitButton(page).press('Enter');
	await page.locator(TABLE).waitFor({ state: 'visible', timeout: TIMEOUT_MS });
	await page.waitForTimeout(MOVE_MS);
}

/** Play, in the bar at the plaza's foot, by its mark. */
const sitButton = (page: Page) => page.locator('button.play');

/** Milliseconds since the page's navigation, on its own clock. */
const pageNow = (page: Page): Promise<number> =>
	page.evaluate(() =>
		(globalThis as unknown as { performance: { now(): number } }).performance.now(),
	);

/** The long tasks while `step` runs and settles. */
export async function tasksOf({ page }: Session, step: () => Promise<void>): Promise<LongTask[]> {
	const from = await pageNow(page);
	await step();
	await page.waitForTimeout(SETTLE_MS);
	const to = await pageNow(page);
	return tasksBetween((await page.evaluate(readTimings)).longTasks, from, to);
}

/** Makes the page's processor `rate` times slower than the machine's, or 1 for full speed. */
export const slowDown = ({ cdp }: Session, rate: number): Promise<unknown> =>
	cdp.send('Emulation.setCPUThrottlingRate', { rate });

/** What the page holds, after collecting its garbage. */
export async function measureMemory({ page, cdp }: Session): Promise<Memory> {
	await page.waitForTimeout(SETTLE_MS);
	// Twice: what the first frees can let more go.
	await cdp.send('HeapProfiler.collectGarbage');
	await cdp.send('HeapProfiler.collectGarbage');
	const { usedSize } = await cdp.send('Runtime.getHeapUsage');
	return { heap: usedSize, webgl: await page.evaluate(readWebGL, PLAZA_HOST) };
}

/** Leaks on purpose, to see the check fail: some of the heap, and a texture on the plaza. */
export const leak = ({ page }: Session): Promise<void> => page.evaluate(leakOnPurpose, PLAZA_HOST);
