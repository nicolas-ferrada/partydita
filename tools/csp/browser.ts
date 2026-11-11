// Runs the page loads in a headless browser through Playwright, Chromium or WebKit, collecting what
// each one reports.
import {
	chromium,
	errors,
	webkit,
	type Browser,
	type BrowserContextOptions,
} from 'playwright-core';
import { recordFirstTier, type TierGlobals } from './firstTier.ts';
import {
	classifyConsole,
	describeMessage,
	describeViolation,
	type LoadReport,
	type PlazaKind,
	type ViolationEvent,
} from './verdict.ts';

/**
 * How a load has the browser draw: the 3D plaza on the CPU, as without a graphics card, or with
 * WebGL2 off, as on a device with only the first WebGL, where the 2D plaza must show.
 */
export type Drawing = 'cpu' | 'no-webgl2';

/** One way of opening the page: a device, the path and query to open, and how the browser draws. */
export interface Load {
	readonly name: string;
	/** The path and query, from the server's origin. */
	readonly path: string;
	readonly device: BrowserContextOptions;
	readonly drawing: Drawing;
}

/** The browsers the loads run in: Chromium, as Chrome and Discord draw, or WebKit, as Safari. */
export const BROWSERS = ['chromium', 'webkit'] as const;

export type BrowserName = (typeof BROWSERS)[number];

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
	readonly browser: BrowserName;
	/** A browser installed on the machine, such as chrome, instead of Playwright's own Chromium. */
	readonly channel?: string | undefined;
}

/** How a browser draws as a load asks. */
interface Setup {
	/** The browser's command-line flags. */
	readonly args: readonly string[];
	/** Run in the page before its own code. */
	readonly script?: () => void;
	/**
	 * Whether the 3D plaza then draws on the CPU, so that it must start on the low tier and show the
	 * notice on drawing without the graphics card, or doesn't, so that the notice mustn't show. Null
	 * where the browser can't be told, and neither is judged.
	 */
	readonly software: boolean | null;
}

const SETUPS: Readonly<Record<BrowserName, Readonly<Record<Drawing, Setup>>>> = {
	chromium: {
		// SwiftShader, whatever the machine has: an installed Chrome would draw on its graphics card
		// otherwise. Chrome takes SwiftShader for WebGL only when told it's safe to.
		cpu: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], software: true },
		'no-webgl2': { args: ['--disable-webgl2'], software: false },
	},
	webkit: {
		// WebKit takes no flag to draw on the CPU, and names its renderer "Apple GPU" whatever it
		// draws on, as Safari does, so the plaza can't tell: it draws as it does, wherever it does.
		cpu: { args: [], software: null },
		// Nor one to turn WebGL2 off: the page is refused a WebGL2 context instead.
		'no-webgl2': { args: [], script: refuseWebGL2, software: false },
	},
};

const INSTALL: Readonly<Record<BrowserName, string>> = {
	chromium:
		"Install Playwright's Chromium with `npx playwright-core install --only-shell chromium`, or use an installed Chrome with `npm run check:csp -- --channel=chrome`.",
	webkit:
		"Install Playwright's WebKit with `npx playwright-core install webkit`, and on Linux its system libraries too, with `npx playwright-core install --with-deps webkit`.",
};

// Generous, for a cold start on a slow CI machine: the time itself is reported, not judged.
const FIRST_SCREEN_TIMEOUT_MS = 15_000;
// Longer still: headless Chromium draws the plaza on the CPU, with SwiftShader.
const PLAZA_TIMEOUT_MS = 60_000;
// The notice shows as the plaza draws, so this only covers a busy machine.
const NOTICE_TIMEOUT_MS = 5_000;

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
 * Opens `origin` once per load, one after another, each in a browser of its own: launched as the
 * load draws, and closed even on failure.
 */
export async function runLoads(
	origin: string,
	loads: readonly Load[],
	options: LoadOptions,
): Promise<LoadReport[]> {
	const reports: LoadReport[] = [];
	for (const load of loads) {
		const setup = SETUPS[options.browser][load.drawing];
		const browser = await launch(options.browser, options.channel, setup.args);
		try {
			reports.push(await runLoad(browser, origin, load, setup, options));
		} finally {
			await browser.close();
		}
	}
	return reports;
}

function launch(
	name: BrowserName,
	channel: string | undefined,
	args: readonly string[],
): Promise<Browser> {
	const type = name === 'webkit' ? webkit : chromium;
	return type.launch({ args: [...args], ...(channel ? { channel } : {}) }).catch((error) => {
		throw new Error(`The browser didn't start. ${INSTALL[name]}`, { cause: error });
	});
}

async function runLoad(
	browser: Browser,
	origin: string,
	load: Load,
	setup: Setup,
	{ firstScreen, plaza, notice, tier, plazaFiles }: LoadOptions,
): Promise<LoadReport> {
	const shows: PlazaKind = load.drawing === 'no-webgl2' ? '2d' : '3d';
	const context = await browser.newContext(load.device);
	try {
		// Init scripts reach the page through the browser's debugging protocol, so the CSP doesn't
		// block them, and this one listens before any of the page's own code runs.
		await context.addInitScript(recordViolations);
		// Kept in the page as it happens: right after its first frame, the plaza can hold the page
		// for longer than a read from here would wait, on a slow machine drawing on the CPU.
		await context.addInitScript(recordFirstTier, tier);
		if (setup.script) await context.addInitScript(setup.script);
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
		const firstScreenMs = await since(firstScreen, 'visible', FIRST_SCREEN_TIMEOUT_MS);
		// Settled one way or the other, so a load that shows the other plaza doesn't wait for the
		// timeout.
		const settledMs = await since(`${plaza['3d']}, ${plaza['2d']}`, 'attached', PLAZA_TIMEOUT_MS);
		const plazaMs = (await page.locator(plaza[shows]).count()) > 0 ? settledMs : null;
		// Waits for the page's last requests, so a violation in any of them is caught too.
		await page.waitForLoadState('networkidle');
		const noticeShown = setup.software
			? (await since(notice, 'visible', NOTICE_TIMEOUT_MS)) !== null
			: await page.locator(notice).first().isVisible();
		const events = await page.evaluate(
			() => (globalThis as unknown as PageGlobals).cspViolations ?? [],
		);
		const firstTier =
			shows === '3d'
				? await page.evaluate(() => (globalThis as unknown as TierGlobals).firstTier ?? null)
				: null;
		return {
			name: load.name,
			plaza: shows,
			firstScreenMs,
			plazaMs,
			plazaFiles:
				shows === '2d' && plazaFiles ? plazaFiles.filter((file) => requested.has(file)) : null,
			software: setup.software,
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

/** What the WebGL2 refusal changes of the page's globals. */
interface CanvasGlobals {
	readonly HTMLCanvasElement: {
		readonly prototype: { getContext(this: unknown, type: string, ...options: unknown[]): unknown };
	};
}

/**
 * Runs in the page, before its own code: refuses it a WebGL2 context, as a device with only the
 * first WebGL does, and hands it any other as the browser does. Self-contained, since Playwright
 * runs its source in the page.
 */
function refuseWebGL2(): void {
	const canvas = (globalThis as unknown as CanvasGlobals).HTMLCanvasElement.prototype;
	const getContext = canvas.getContext;
	canvas.getContext = function (this: unknown, type: string, ...options: unknown[]): unknown {
		return type === 'webgl2' ? null : getContext.call(this, type, ...options);
	};
}
