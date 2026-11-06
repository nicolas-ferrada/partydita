// Runs the page loads in headless Chromium through Playwright, collecting what each one reports.
import { chromium, errors, type Browser, type BrowserContextOptions } from 'playwright-core';
import {
	classifyConsole,
	describeMessage,
	describeViolation,
	type LoadReport,
	type ViolationEvent,
} from './verdict.ts';

/** One way of opening the page: a device, and the path and query to open. */
export interface Load {
	readonly name: string;
	/** The path and query, from the server's origin. */
	readonly path: string;
	readonly device: BrowserContextOptions;
}

export interface LoadOptions {
	/** A selector for an element of the first screen. */
	readonly firstScreen: string;
	/** Selectors for an element that is there once the plaza has drawn its first frame, or failed. */
	readonly plaza: { readonly drawn: string; readonly failed: string };
	/** A browser installed on the machine, such as chrome, instead of Playwright's own Chromium. */
	readonly channel?: string | undefined;
}

// Generous, for a cold start on a slow CI machine: the time itself is reported, not judged.
const FIRST_SCREEN_TIMEOUT_MS = 15_000;
// Longer still: headless Chromium draws the plaza on the CPU, with SwiftShader.
const PLAZA_TIMEOUT_MS = 60_000;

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

/** Opens `origin` once per load, one after another in one browser, which is closed even on failure. */
export async function runLoads(
	origin: string,
	loads: readonly Load[],
	options: LoadOptions,
): Promise<LoadReport[]> {
	const browser = await chromium
		.launch(options.channel ? { channel: options.channel } : {})
		.catch((error: unknown) => {
			throw new Error(
				"The browser didn't start. Install Playwright's Chromium with `npx playwright-core install --only-shell chromium`, or use an installed Chrome with `npm run check:csp -- --channel=chrome`.",
				{ cause: error },
			);
		});
	try {
		const reports: LoadReport[] = [];
		for (const load of loads) reports.push(await runLoad(browser, origin, load, options));
		return reports;
	} finally {
		await browser.close();
	}
}

async function runLoad(
	browser: Browser,
	origin: string,
	load: Load,
	{ firstScreen, plaza }: LoadOptions,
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
		const firstScreenMs = await since(firstScreen, 'visible', FIRST_SCREEN_TIMEOUT_MS);
		// Settled one way or the other, so a plaza that failed doesn't wait for the timeout.
		const settledMs = await since(`${plaza.drawn}, ${plaza.failed}`, 'attached', PLAZA_TIMEOUT_MS);
		const plazaMs = (await page.locator(plaza.drawn).count()) > 0 ? settledMs : null;
		// Waits for the page's last requests, so a violation in any of them is caught too.
		await page.waitForLoadState('networkidle');
		const events = await page.evaluate(
			() => (globalThis as unknown as PageGlobals).cspViolations ?? [],
		);
		return {
			name: load.name,
			firstScreenMs,
			plazaMs,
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
