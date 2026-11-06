// Runs the page loads in headless Chromium through Playwright, collecting what each one reports.
import { chromium, errors, type Browser, type BrowserContextOptions } from 'playwright-core';
import {
	classifyConsole,
	describeMessage,
	describeViolation,
	type LoadReport,
	type PlazaKind,
	type ViolationEvent,
} from './verdict.ts';

/** One way of opening the page: a device, the path and query to open, and the plaza to expect. */
export interface Load {
	readonly name: string;
	/** The path and query, from the server's origin. */
	readonly path: string;
	readonly device: BrowserContextOptions;
	/** The plaza it must show: the 3D one, or the 2D one where WebGL2 is off. */
	readonly plaza: PlazaKind;
	/**
	 * Whether it draws the 3D plaza on the CPU: the plaza must then start on the low tier and show
	 * the notice on drawing without the graphics card. Where it doesn't, the notice mustn't show.
	 */
	readonly software: boolean;
	/** The browser's command-line flags, such as one that turns WebGL2 off. */
	readonly browserArgs?: readonly string[];
}

export interface LoadOptions {
	/** A selector for an element of the first screen. */
	readonly firstScreen: string;
	/**
	 * Selectors for an element that is there once the 3D plaza has drawn its first frame, or once
	 * the 2D plaza shows.
	 */
	readonly plaza: Readonly<Record<PlazaKind, string>>;
	/** A selector for the notice on drawing without the graphics card. */
	readonly notice: string;
	/** A selector for the 3D plaza's element whose data-tier names the tier it draws at. */
	readonly tier: string;
	/**
	 * The 3D plaza's files, its code and assets, as paths from the origin: a load of the 2D plaza
	 * must request none of them. Left out where they aren't known.
	 */
	readonly plazaFiles?: readonly string[] | undefined;
	/** A browser installed on the machine, such as chrome, instead of Playwright's own Chromium. */
	readonly channel?: string | undefined;
}

// Generous, for a cold start on a slow CI machine: the time itself is reported, not judged.
const FIRST_SCREEN_TIMEOUT_MS = 15_000;
// Longer still: headless Chromium draws the plaza on the CPU, with SwiftShader.
const PLAZA_TIMEOUT_MS = 60_000;
// The notice shows as the plaza draws, and the plaza's canvas says its tier before that, so these
// only cover a busy machine.
const NOTICE_TIMEOUT_MS = 5_000;
const TIER_TIMEOUT_MS = 1_000;

// What the page's globals hold for the violation recorder. The tools are typed without the DOM, and
// these functions run in the page.
interface PageGlobals {
	readonly document: {
		addEventListener(
			type: 'securitypolicyviolation',
			listener: (event: ViolationEvent) => void,
			capture: boolean,
		): void;
	};
	cspViolations?: ViolationEvent[];
}

/**
 * Opens `origin` once per load, one after another, each in a browser of its own: launched with the
 * load's flags, and closed even on failure.
 */
export async function runLoads(
	origin: string,
	loads: readonly Load[],
	options: LoadOptions,
): Promise<LoadReport[]> {
	const reports: LoadReport[] = [];
	for (const load of loads) {
		const browser = await launch(options.channel, load.browserArgs ?? []);
		try {
			reports.push(await runLoad(browser, origin, load, options));
		} finally {
			await browser.close();
		}
	}
	return reports;
}

function launch(channel: string | undefined, args: readonly string[]): Promise<Browser> {
	return chromium.launch({ args: [...args], ...(channel ? { channel } : {}) }).catch((error) => {
		throw new Error(
			"The browser didn't start. Install Playwright's Chromium with `npx playwright-core install --only-shell chromium`, or use an installed Chrome with `npm run check:csp -- --channel=chrome`.",
			{ cause: error },
		);
	});
}

async function runLoad(
	browser: Browser,
	origin: string,
	load: Load,
	{ firstScreen, plaza, notice, tier, plazaFiles }: LoadOptions,
): Promise<LoadReport> {
	const context = await browser.newContext(load.device);
	try {
		// Init scripts reach the page through the browser's debugging protocol, so the CSP doesn't
		// block them, and this one listens before any of the page's own code runs.
		await context.addInitScript(recordViolations);
		const page = await context.newPage();
		const cspMessages: string[] = [];
		const consoleErrors: string[] = [];
		const uncaught: string[] = [];
		page.on('console', (message) => {
			const kind = classifyConsole(message.type(), message.text());
			const line = describeMessage(message.text(), message.location().url);
			if (kind === 'csp') cspMessages.push(line);
			if (kind === 'error') consoleErrors.push(line);
		});
		page.on('pageerror', (error) => uncaught.push(error.stack ?? error.message));
		// The files the page asks of its own origin, by their paths from it.
		const requested = new Set<string>();
		const own = new URL(origin).origin;
		page.on('request', (request) => {
			const url = new URL(request.url());
			if (url.origin === own) requested.add(url.pathname.slice(1));
		});

		const start = performance.now();
		await page.goto(new URL(load.path, origin).href, { waitUntil: 'commit' });
		const since = async (
			selector: string,
			state: 'visible' | 'attached',
			timeout: number,
		): Promise<number | null> => {
			try {
				await page.locator(selector).first().waitFor({ state, timeout });
				return performance.now() - start;
			} catch (error) {
				if (!(error instanceof errors.TimeoutError)) throw error;
				return null;
			}
		};
		/** The attribute of the first element that matches, or null where there's none. */
		const attribute = async (selector: string, name: string): Promise<string | null> => {
			try {
				return await page
					.locator(selector)
					.first()
					.getAttribute(name, { timeout: TIER_TIMEOUT_MS });
			} catch (error) {
				if (!(error instanceof errors.TimeoutError)) throw error;
				return null;
			}
		};
		const firstScreenMs = await since(firstScreen, 'visible', FIRST_SCREEN_TIMEOUT_MS);
		// Settled one way or the other, so a load that shows the other plaza doesn't wait for the
		// timeout.
		const settledMs = await since(`${plaza['3d']}, ${plaza['2d']}`, 'attached', PLAZA_TIMEOUT_MS);
		const plazaMs = (await page.locator(plaza[load.plaza]).count()) > 0 ? settledMs : null;
		// Read at once, while it's still the tier of the first frame: the governor doesn't judge the
		// first seconds after a load.
		const firstTier =
			load.plaza === '3d' && plazaMs !== null ? await attribute(tier, 'data-tier') : null;
		// Waits for the page's last requests, so a violation in any of them is caught too.
		await page.waitForLoadState('networkidle');
		const noticeShown = load.software
			? (await since(notice, 'visible', NOTICE_TIMEOUT_MS)) !== null
			: await page.locator(notice).first().isVisible();
		const events = await page.evaluate(
			() => (globalThis as unknown as PageGlobals).cspViolations ?? [],
		);
		return {
			name: load.name,
			plaza: load.plaza,
			firstScreenMs,
			plazaMs,
			plazaFiles:
				load.plaza === '2d' && plazaFiles ? plazaFiles.filter((file) => requested.has(file)) : null,
			software: load.software,
			firstTier,
			noticeShown,
			violations: [...events.map(describeViolation), ...cspMessages],
			consoleErrors,
			uncaught,
		};
	} finally {
		await context.close();
	}
}

/** Runs in the page: keeps every securitypolicyviolation event for the check to read. */
function recordViolations(): void {
	const page = globalThis as unknown as PageGlobals;
	const seen: ViolationEvent[] = [];
	page.cspViolations = seen;
	page.document.addEventListener(
		'securitypolicyviolation',
		(event) =>
			seen.push({
				effectiveDirective: event.effectiveDirective,
				blockedURI: event.blockedURI,
				sourceFile: event.sourceFile,
				lineNumber: event.lineNumber,
			}),
		true,
	);
}
