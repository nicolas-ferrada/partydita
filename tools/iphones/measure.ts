// Opens the screens at each iPhone's size in Playwright's WebKit, a stand-in for Safari, with the
// server faked in the page as the accessibility check fakes it and the 3D plaza over the game as a
// phone shows it, and reads where the game's stage stands once the page is still.
import { join } from 'node:path';
import { webkit, type Browser, type Page } from 'playwright-core';
import { fakeServer } from '../a11y/fake.ts';
import type { State } from '../a11y/state.ts';
import type { IPhone, Screen } from './sizes.ts';
import type { Stage } from './verdict.ts';

/** One screen on one iPhone. */
export interface Look {
	readonly iphone: IPhone;
	readonly screen: Screen;
	readonly state: State;
}

export interface MeasureOptions {
	/** How many pages open at once. */
	readonly workers: number;
	/** A folder to save a screenshot of each look in. */
	readonly shots?: string | undefined;
}

// The plaza drawn at its lightest: its strip takes the same height whatever it draws.
const PLAZA_ON = { 'partydita.graphics': 'low' };
// Generous: with several at once, each draws its plaza on the processor.
const SHOWS_TIMEOUT_MS = 30_000;
// The page is still once nothing in it has moved for this long, and is given this long to be.
const STILL_MS = 800;
const STILL_TIMEOUT_MS = 15_000;
const LOOK_EVERY_MS = 100;

/** What `measure` reads of the page: the tools build without the DOM's types. */
interface PageGlobals {
	readonly innerWidth: number;
	readonly innerHeight: number;
	readonly document: {
		querySelector(selector: string): {
			getBoundingClientRect(): {
				readonly left: number;
				readonly top: number;
				readonly width: number;
				readonly height: number;
			};
		} | null;
	};
}

/** Measures each look, in order. */
export async function measureLooks(
	origin: string,
	looks: readonly Look[],
	{ workers, shots }: MeasureOptions,
): Promise<Stage[]> {
	const browser = await webkit.launch().catch((error: unknown) => {
		throw new Error(
			"The browser didn't start. Install Playwright's WebKit with `npx playwright-core install webkit`.",
			{ cause: error },
		);
	});
	try {
		const stages: Stage[] = [];
		let next = 0;
		const worker = async (): Promise<void> => {
			while (next < looks.length) {
				const index = next++;
				stages[index] = await measureOne(browser, origin, looks[index]!, shots);
			}
		};
		await Promise.all(Array.from({ length: Math.min(workers, looks.length) }, worker));
		return stages;
	} finally {
		await browser.close();
	}
}

async function measureOne(
	browser: Browser,
	origin: string,
	{ iphone, screen, state }: Look,
	shots: string | undefined,
): Promise<Stage> {
	const { name, width, height } = iphone;
	const context = await browser.newContext({
		viewport: { width, height },
		deviceScaleFactor: 2,
		isMobile: true,
		hasTouch: true,
		locale: 'es-419',
		// Nothing shakes the square while it's read.
		reducedMotion: 'reduce',
		serviceWorkers: 'block',
	});
	try {
		await fakeServer(context, { ...state, storage: { ...state.storage, ...PLAZA_ON } });
		const page = await context.newPage();
		const address = new URL('/', origin);
		if (state.room) address.searchParams.set('room', state.room.code);
		await page.goto(address.href);
		await page.waitForSelector('.stage .square', { timeout: SHOWS_TIMEOUT_MS });
		await page.waitForSelector('[data-plaza="drawn"]', {
			state: 'attached',
			timeout: SHOWS_TIMEOUT_MS,
		});
		const stage = await still(page);
		if (shots !== undefined) {
			await page.screenshot({ path: join(shots, `${screen} ${width}x${height}.png`) });
		}
		return stage;
	} catch (error) {
		throw new Error(`${screen} on an iPhone ${name} (${width}x${height}) wasn't measured.`, {
			cause: error,
		});
	} finally {
		await context.close();
	}
}

/** The stage once it has stood where it is for a while, as the strip over it and its shape settle. */
async function still(page: Page): Promise<Stage> {
	const until = Date.now() + STILL_TIMEOUT_MS;
	let last = '';
	let since = Date.now();
	while (Date.now() < until) {
		const stage = await page.evaluate(measure);
		const now = JSON.stringify(stage);
		if (now !== last) {
			last = now;
			since = Date.now();
		} else if (stage !== null && Date.now() - since >= STILL_MS) return stage;
		await page.waitForTimeout(LOOK_EVERY_MS);
	}
	throw new Error("The stage didn't stay still.");
}

/** Read in the page: where the square stands, and what goes with it. */
function measure(): Stage | null {
	const page = globalThis as unknown as PageGlobals;
	const boxOf = (selector: string) => {
		const box = page.document.querySelector(selector)?.getBoundingClientRect();
		return box && { left: box.left, top: box.top, width: box.width, height: box.height };
	};
	const square = boxOf('.stage .square');
	const side = boxOf('.stage .side');
	if (!square || !side) return null;
	return { page: { width: page.innerWidth, height: page.innerHeight }, square, side };
}
