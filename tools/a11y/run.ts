// Plays each screen state in each look, a size and a language, in headless Chromium, with the
// server faked as the state says, and audits it once it shows and has settled, then walks it as the
// look asks (walk.ts). Several pages play at once, each in a browser context of its own.
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
	chromium,
	errors,
	type Browser,
	type BrowserContextOptions,
	type CDPSession,
	type ElementHandle,
	type Locator,
	type Page,
} from 'playwright-core';
import { en } from '../../packages/core/src/i18n/en.ts';
import { es } from '../../packages/core/src/i18n/es.ts';
import { audit } from './audit.ts';
import { fakeServer, type FakedServer } from './fake.ts';
import type { Named, State, Step } from './state.ts';
import type { Audit } from './verdict.ts';
import { walk, type Walks } from './walk.ts';
import { installWalker } from './walker.ts';

/** A size and a language a state is audited in, and what else it's walked for. */
export interface Look extends Walks {
	/** As the report names it, such as "390x844 es". */
	readonly name: string;
	readonly device: BrowserContextOptions;
	readonly language: 'en' | 'es';
}

const TEXTS = { en, es } as const;

// Generous, for a cold start on a slow CI machine: a game's code comes in a chunk of its own.
const SHOWS_TIMEOUT_MS = 15_000;
// How long a step waits for what it presses.
const STEP_TIMEOUT_MS = 10_000;
// How the browser says a request failed, in the console.
const FAILED_TO_LOAD = 'Failed to load resource:';
// How many times as fast as written the page's animations play.
const ANIMATION_SPEED = 10;
// The longest the check waits for what moves on screen to stop, such as a dialog sliding in.
const SETTLE_TIMEOUT_MS = 3_000;

// The layers over the screen, as the walker counts them.
const LAYERS = '[role="dialog"], [role="alertdialog"], dialog[open]';

// What the page holds for a simulated controller's press.
interface PadGlobals {
	readonly marked: { setAttribute(name: string, value: string): void };
}

// What the page's globals hold for finding what opened a layer.
interface LayerGlobals {
	readonly document: {
		readonly activeElement: {
			closest(selector: string): { contains(other: unknown): boolean } | null;
		} | null;
	};
}

// What the page's globals hold for the settling below. The tools are typed without the DOM, and
// these functions run in the page.
interface PageGlobals {
	readonly document: {
		getAnimations(): {
			readonly finished: Promise<unknown>;
			readonly effect: { getComputedTiming(): { iterations?: number } } | null;
		}[];
	};
	requestAnimationFrame(run: () => void): void;
}

export interface RunOptions {
	/** A browser installed on the machine, such as chrome, instead of Playwright's own Chromium. */
	readonly channel?: string | undefined;
	/** How many pages play at once. */
	readonly workers: number;
	/** A folder to save a screenshot of each state in each look in, as it's audited or failed. */
	readonly shots?: string | undefined;
	/** Called with each state's audits in every look, once they're all in, in the list's order. */
	readonly onState?: (state: State, audits: readonly Audit[]) => void;
}

/** Audits every state in every look, against the build served at `origin`. */
export async function auditStates(
	origin: string,
	states: readonly State[],
	looks: readonly Look[],
	options: RunOptions,
): Promise<Audit[]> {
	const browser = await launch(options.channel);
	try {
		const jobs = states.flatMap((state) => looks.map((look) => ({ state, look })));
		const results: (Audit | undefined)[] = jobs.map(() => undefined);
		// Each state is reported once all its looks are in, in the list's order.
		let reported = 0;
		const report = () => {
			while (reported < states.length) {
				const first = reported * looks.length;
				const audits = results.slice(first, first + looks.length);
				if (!audits.every((audit) => audit !== undefined)) return;
				options.onState?.(states[reported]!, audits);
				reported += 1;
			}
		};
		let next = 0;
		const worker = async () => {
			while (next < jobs.length) {
				const index = next++;
				const { state, look } = jobs[index]!;
				results[index] = await auditOne(browser, origin, state, look, options.shots);
				report();
			}
		};
		await Promise.all(Array.from({ length: Math.min(options.workers, jobs.length) }, worker));
		return results.filter((audit) => audit !== undefined);
	} finally {
		await browser.close();
	}
}

function launch(channel: string | undefined): Promise<Browser> {
	return chromium.launch(channel ? { channel } : {}).catch((error: unknown) => {
		throw new Error(
			"The browser didn't start. Install Playwright's Chromium with `npx playwright-core install --only-shell chromium`, or use an installed Chrome with `npm run check:a11y -- --channel=chrome`.",
			{ cause: error },
		);
	});
}

/** Plays `state` in `look` in a context of its own, and audits and walks it. */
async function auditOne(
	browser: Browser,
	origin: string,
	state: State,
	look: Look,
	shots: string | undefined,
): Promise<Audit> {
	const context = await browser.newContext({
		...look.device,
		locale: look.language === 'es' ? 'es-419' : 'en-US',
		serviceWorkers: 'block',
		...(look.lessMotion ? { reducedMotion: 'reduce' as const } : {}),
	});
	const problems: string[] = [];
	const base = { state: state.name, look: look.name, violations: [], incomplete: [] };
	try {
		const server = await fakeServer(context, state);
		const page = await context.newPage();
		page.on('console', (message) => {
			// A call that failed says so here, as the server's answers below do.
			if (message.type() === 'error' && !message.text().startsWith(FAILED_TO_LOAD))
				problems.push(`console error: ${message.text()}`);
		});
		// A file of the build's that failed, or an answer the state doesn't give: the API's calls
		// it doesn't answer, the faked server keeps.
		page.on('response', (response) => {
			const { pathname } = new URL(response.url());
			const status = response.status();
			if (status < 400 || pathname.startsWith('/api/')) return;
			if (!state.answers.some((answer) => answer.path === pathname && answer.status === status))
				problems.push(`${status} for ${pathname}`);
		});
		page.on('pageerror', (error) => problems.push(`uncaught: ${error.message}`));
		// What moves on screen plays faster, to the same end, so that the audit reads what stays
		// sooner: a screen's first moments are no state of their own.
		const devtools = await context.newCDPSession(page);
		await devtools.send('Animation.enable');
		await devtools.send('Animation.setPlaybackRate', { playbackRate: ANIMATION_SPEED });
		// Where a step runs the page's clock on: until then, it runs as the real one.
		if (state.steps.some((step) => 'later' in step)) await page.clock.install();
		const path = state.room ? `/?room=${state.room.code}` : '/';
		await page.goto(new URL(path, origin).href);
		// Through the debugging protocol, which shoots the page as it's laid out, zoomed in too, where
		// Playwright's own screenshot would lay it out at the look's size first.
		const shoot = async (suffix?: string) => {
			if (shots === undefined) return;
			const file = `${state.name.replaceAll('/', '.')} ${look.name}${suffix ? ` ${suffix}` : ''}.png`;
			const { data } = await devtools.send('Page.captureScreenshot', { format: 'png' });
			await writeFile(join(shots, file), Buffer.from(data, 'base64'));
		};
		// What the steps pressed, in order, and whether the last step was one: then the layer it shows,
		// if any, was opened by one of them.
		const pressed: ElementHandle[] = [];
		let lastPressed = false;
		try {
			for (const step of state.steps) {
				const handle = await play(page, look, server, devtools, step);
				lastPressed = handle !== undefined;
				if (handle) pressed.push(handle);
			}
			await find(page, look, state.shows).waitFor({ state: 'visible', timeout: SHOWS_TIMEOUT_MS });
		} catch (error) {
			if (!(error instanceof errors.TimeoutError)) throw error;
			const why = error.message.split('\n')[0] ?? error.message;
			await shoot();
			return { ...base, error: why, problems: [...problems, ...server.problems] };
		}
		await settle(page);
		await shoot();
		const opener = lastPressed ? await openerOf(page, pressed) : undefined;
		const found = await audit(page);
		const walked = await walk(page, devtools, look.device, look, opener, shoot).catch(
			(error: unknown) => {
				problems.push(`the walks stopped: ${error instanceof Error ? error.message : error}`);
				return [];
			},
		);
		return {
			...base,
			violations: [...found.violations, ...walked],
			incomplete: found.incomplete,
			problems: [...problems, ...server.problems],
		};
	} finally {
		await context.close();
	}
}

/**
 * Plays a step: a press as the look's player presses, a tap on a touch screen. Gives what it
 * pressed, where it pressed something. A simulated controller's A isn't one: what it opens has no
 * opener to close back to, since the walks' own keys would count as the player's press by then.
 */
async function play(
	page: Page,
	look: Look,
	server: FakedServer,
	devtools: CDPSession,
	step: Step,
): Promise<ElementHandle | undefined> {
	if ('send' in step) return void (await server.send(step.send));
	if ('drop' in step) return void (await server.drop());
	if ('later' in step) return void (await page.clock.fastForward(step.later));
	if ('pad' in step) return void (await padPress(page, look, devtools, step.pad));
	const target = find(page, look, step.press);
	const pressed = await target.elementHandle({ timeout: STEP_TIMEOUT_MS });
	if (look.device.hasTouch) await target.tap({ timeout: STEP_TIMEOUT_MS });
	else await target.click({ timeout: STEP_TIMEOUT_MS });
	return pressed;
}

// Marks what a simulated controller's A is pressed on, until it's pressed.
const PAD_TARGET = 'data-a11y-pad';

/**
 * Takes the focus to `target` and presses a simulated controller's A on it, where the browser counts
 * no press of the player's own: Playwright's own calls into the page count as one, for a few
 * seconds, so the focus and the press go through the debugging protocol, once those have passed.
 */
async function padPress(
	page: Page,
	look: Look,
	devtools: CDPSession,
	target: Named | string,
): Promise<void> {
	const element = await find(page, look, target).elementHandle({ timeout: STEP_TIMEOUT_MS });
	await element.evaluate(
		(marked, name) => (marked as PadGlobals['marked']).setAttribute(name, ''),
		PAD_TARGET,
	);
	await page.evaluate(installWalker);
	const { exceptionDetails } = await devtools.send('Runtime.evaluate', {
		expression: `(async () => {
			while (navigator.userActivation.isActive) await new Promise((done) => setTimeout(done, 100));
			const target = document.querySelector('[${PAD_TARGET}]');
			target.removeAttribute('${PAD_TARGET}');
			target.focus();
			await globalThis.a11yWalk.press('a');
		})()`,
		awaitPromise: true,
		timeout: STEP_TIMEOUT_MS,
	});
	if (exceptionDetails) throw new Error(`A wasn't pressed: ${exceptionDetails.text}`);
}

/**
 * What opened the layer the focus settled in: the last press still on the page outside it, since a
 * press inside it, as a member's menu's "Remove", which asks in the same dialog in its place, moved
 * within the layer rather than open it. The last press, where the focus is in no layer, or where
 * every press went with what it opened.
 */
async function openerOf(page: Page, pressed: readonly ElementHandle[]): Promise<ElementHandle> {
	const at = await page.evaluate(
		([elements, layers]) => {
			const layer =
				(globalThis as unknown as LayerGlobals).document.activeElement?.closest(layers) ?? null;
			if (layer === null) return elements.length - 1;
			for (let at = elements.length - 1; at >= 0; at -= 1) {
				const element = elements[at] as { readonly isConnected: boolean };
				if (element.isConnected && !layer.contains(element)) return at;
			}
			return elements.length - 1;
		},
		[pressed, LAYERS] as const,
	);
	return pressed[at]!;
}

/** The first element a CSS selector finds, or the first a name names in the look's language. */
function find(page: Page, look: Look, target: Named | string): Locator {
	if (typeof target === 'string') return page.locator(target).first();
	const text: string = TEXTS[look.language][target.name];
	const name = text.replace(/\{(\w+)\}/g, (whole, key: string) =>
		String(target.values?.[key] ?? whole),
	);
	const found =
		target.role === 'text'
			? page.getByText(name, { exact: true })
			: page.getByRole(target.role ?? 'button', { name, exact: true });
	return found.first();
}

/**
 * Waits until what moves on screen has stopped, such as a dialog sliding in, so that the audit
 * reads what stays: only what ends, never a spinner that turns for as long as it shows.
 */
async function settle(page: Page): Promise<void> {
	await page.evaluate(async (timeout) => {
		const page = globalThis as unknown as PageGlobals;
		const ending = page.document
			.getAnimations()
			.filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
			.map((animation) => animation.finished.catch(() => {}));
		await Promise.race([Promise.all(ending), new Promise((done) => setTimeout(done, timeout))]);
		// Two frames, so that what the last animation's end changed is drawn.
		await new Promise<void>((done) =>
			page.requestAnimationFrame(() => page.requestAnimationFrame(done)),
		);
	}, SETTLE_TIMEOUT_MS);
}
