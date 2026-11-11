// A cold load of the page on a profile: when it first paints, shows its first screen, enables its
// first button and draws the plaza's first frame, the bytes it took before its first screen, and
// every long task until the plaza settles.
import { errors, type Browser, type CDPSession } from 'playwright-core';
import { hideGamepads, readTimings, startProbe, type LongTask } from './probe.ts';
import type { Profile } from './profiles.ts';

/** The moments a load times, by the element each one shows. */
export interface LoadMilestones {
	/** An element of the first screen. */
	readonly firstScreen: string;
	/** The first screen's button, once it's enabled. */
	readonly firstButton: string;
	/** An element there once the plaza is drawn. */
	readonly plaza: string;
}

export interface LoadResult {
	readonly profile: string;
	/** Milliseconds from the navigation's start, or null where it never came. */
	readonly firstPaint: number | null;
	readonly firstScreen: number | null;
	readonly firstButton: number | null;
	readonly plaza: number | null;
	/** Bytes over the network, the page's and its files', before the first screen was drawn. */
	readonly bytesBeforeFirstScreen: number | null;
	/** Every long task from the navigation until the plaza settled. */
	readonly longTasks: readonly LongTask[];
}

// Generous, for a slow CI machine on a throttled profile: the times themselves are reported.
const TIMEOUT_MS = 60_000;
// After the plaza's first frame, the long tasks that follow it, as its late textures, still count.
const SETTLE_MS = 3_000;

/** Applies `profile`'s processor and network to the page, through Chrome's debugging protocol. */
export async function throttle(cdp: CDPSession, { cpu, network }: Profile): Promise<void> {
	await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
	if (!network) return;
	await cdp.send('Network.enable');
	await cdp.send('Network.emulateNetworkConditions', {
		offline: false,
		latency: network.latency,
		downloadThroughput: network.download,
		uploadThroughput: network.upload,
	});
}

/** Opens `url` cold, on `profile`, in a context of its own, and times it. */
export async function runLoad(
	browser: Browser,
	url: string,
	profile: Profile,
	milestones: LoadMilestones,
	plazaHost: string,
): Promise<LoadResult> {
	const context = await browser.newContext(profile.device);
	try {
		await context.addInitScript(hideGamepads);
		await context.addInitScript(startProbe, { milestones: { ...milestones }, plazaHost });
		const page = await context.newPage();
		const cdp = await context.newCDPSession(page);
		await throttle(cdp, profile);
		await page.goto(url, { waitUntil: 'commit' });
		try {
			await page
				.locator(milestones.plaza)
				.first()
				.waitFor({ state: 'attached', timeout: TIMEOUT_MS });
		} catch (error) {
			if (!(error instanceof errors.TimeoutError)) throw error;
		}
		await page.waitForTimeout(SETTLE_MS);
		const { longTasks, shown } = await page.evaluate(readTimings);
		const firstScreen = shown['firstScreen'] ?? null;
		const { firstPaint, bytes } = await page.evaluate(network, firstScreen);
		return {
			profile: profile.name,
			firstPaint,
			firstScreen,
			firstButton: shown['firstButton'] ?? null,
			plaza: shown['plaza'] ?? null,
			bytesBeforeFirstScreen: bytes,
			longTasks,
		};
	} finally {
		await context.close();
	}
}

interface TimingGlobals {
	readonly performance: {
		getEntriesByType(
			type: 'paint',
		): readonly { readonly name: string; readonly startTime: number }[];
		getEntriesByType(
			type: 'navigation' | 'resource',
		): readonly { readonly responseEnd: number; readonly transferSize: number }[];
	};
}

/**
 * Runs in the page: when it first painted, and the bytes its page and files took over the network
 * until `until`, from the browser's own timings, or null without one.
 */
function network(until: number | null): { firstPaint: number | null; bytes: number | null } {
	const { performance } = globalThis as unknown as TimingGlobals;
	const paint = performance.getEntriesByType('paint').find(({ name }) => name === 'first-paint');
	const bytes =
		until === null
			? null
			: [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
					.filter(({ responseEnd }) => responseEnd <= until)
					.reduce((sum, { transferSize }) => sum + transferSize, 0);
	return { firstPaint: paint?.startTime ?? null, bytes };
}
