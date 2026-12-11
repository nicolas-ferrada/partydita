// Walks a state once it has settled and axe-core has audited it, as its look asks: by the keyboard's
// Tab and a simulated controller's d-pad, with the top layer closed by Escape and B and opened again
// by A; for what moves with less motion asked for; and zoomed to 200%. In every look, it reads a
// foot stuck over what scrolls, as a lobby's Start bar, against what passes under it, and where the
// look asks, whether what it sticks over scrolls at all. Each walk's findings come from what the
// walker reads in the page (walker.ts).
import type { BrowserContextOptions, CDPSession, ElementHandle, Page } from 'playwright-core';
import type { Finding } from './verdict.ts';
import {
	askedFirst,
	footFindings,
	layerFindings,
	motionFindings,
	padFindings,
	tabFindings,
	zoomFindings,
	type LayerWalk,
	type TabStop,
	type TabWalk,
} from './walkFindings.ts';
import { installWalker, type Control, type Walker } from './walker.ts';

/** A size a look zooms to, as the browser lays the page out at 200%. */
export interface Zoom {
	readonly width: number;
	readonly height: number;
	readonly deviceScaleFactor: number;
}

/** What a look walks, besides axe-core's audit. */
export interface Walks {
	/** Whether the keyboard and a simulated controller walk each state, and close its top layer. */
	readonly keys?: boolean;
	/** Whether it asks for less motion, and checks that nothing moves once a state settles. */
	readonly lessMotion?: boolean;
	/** The size it zooms each state to, at the pixel ratio 200% gives it. */
	readonly zoom?: Zoom;
	/** Whether what a foot sticks over must fit the screen, as a game's lobby on a short phone. */
	readonly fits?: boolean;
}

// How many Tab presses past the page's controls the walk goes before it gives up on coming round.
const TAB_MARGIN = 20;
// How many presses the d-pad's walk may take for each control it must reach: one per direction.
const PRESSES_PER_CONTROL = 4;
// The longest the walks of one state may take, for a page that stops answering.
const WALKS_TIMEOUT_MS = 60_000;

/** Calls the walker in the page. */
function ask<M extends keyof Walker>(
	page: Page,
	method: M,
	...args: Parameters<Walker[M]>
): Promise<Awaited<ReturnType<Walker[M]>>> {
	return page.evaluate(
		([method, args]) => {
			const walker = (
				globalThis as unknown as { a11yWalk: Record<string, (...args: unknown[]) => unknown> }
			).a11yWalk;
			return walker[method]!(...args);
		},
		[method, args] as [string, unknown[]],
	) as Promise<Awaited<ReturnType<Walker[M]>>>;
}

/**
 * Walks the state on `page` as `walks` asks, and gives what it finds. `opener` is what the state's
 * last step pressed, if it was a press; `shoot` saves a screenshot, named by its suffix.
 */
export async function walk(
	page: Page,
	devtools: CDPSession,
	device: BrowserContextOptions,
	walks: Walks,
	opener: ElementHandle | undefined,
	shoot: (suffix: string) => Promise<void>,
): Promise<Finding[]> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const late = new Promise<never>((_, reject) => {
		timer = setTimeout(
			() => reject(new Error(`the walks took over ${WALKS_TIMEOUT_MS / 1000} s`)),
			WALKS_TIMEOUT_MS,
		);
	});
	try {
		return await Promise.race([walkAll(page, devtools, device, walks, opener, shoot), late]);
	} finally {
		clearTimeout(timer);
	}
}

async function walkAll(
	page: Page,
	devtools: CDPSession,
	device: BrowserContextOptions,
	walks: Walks,
	opener: ElementHandle | undefined,
	shoot: (suffix: string) => Promise<void>,
): Promise<Finding[]> {
	await page.evaluate(installWalker);
	await ask(page, 'remember');
	const findings: Finding[] = [];
	if (walks.lessMotion) findings.push(...motionFindings(await ask(page, 'moving')));
	// A layer the last press opened, as it settled, before the walks move the focus.
	const layer =
		walks.keys && opener
			? { opener: await ask(page, 'what', opener), settled: await ask(page, 'layers', opener) }
			: undefined;
	if (walks.keys) {
		const tab = await walkTab(page, devtools);
		findings.push(...tabFindings(tab));
		findings.push(...padFindings(tab, await walkPad(page, tab)));
	}
	// In every look, at its own size, before the zoom lays the page out at another.
	findings.push(...footFindings(await ask(page, 'foot'), walks.fits));
	if (walks.zoom) {
		findings.push(...zoomFindings(await zoomIn(page, devtools, device, walks.zoom)));
		await shoot('at 200%');
	}
	if (layer && opener && layer.settled.layers > 0) {
		if (walks.zoom) {
			// The zoom's own size goes first: kept, it would hold the page at 200% under the look's.
			await devtools.send('Emulation.clearDeviceMetricsOverride');
			if (device.viewport) await page.setViewportSize(device.viewport);
			await ask(page, 'calm', 2);
		}
		findings.push(...layerFindings(await walkLayer(page, opener, layer)));
	}
	return findings;
}

/** Presses Tab until the focus comes round, reading each stop and its accessible name. */
async function walkTab(page: Page, devtools: CDPSession): Promise<TabWalk> {
	const controls = await ask(page, 'controls');
	const stops: Omit<TabStop, 'leftLooks'>[] = [];
	const seen = new Set<string>();
	const leftLooks = new Map<string, string>();
	let cycled = false;
	for (let press = 0; press < controls.length + TAB_MARGIN && !cycled; press += 1) {
		await page.keyboard.press('Tab');
		const { stop, left } = await ask(page, 'tab');
		if (left && !leftLooks.has(left.key)) leftLooks.set(left.key, left.looks);
		if (stop === null) continue;
		cycled = seen.has(stop.key);
		if (cycled) break;
		seen.add(stop.key);
		stops.push({ ...stop, name: await focusName(devtools) });
	}
	return {
		controls,
		stops: stops.map((stop) => ({ ...stop, leftLooks: leftLooks.get(stop.key) ?? null })),
		// With nothing to stop on, there's nothing to come round to.
		cycled: cycled || stops.length === 0,
	};
}

/** The accessible name of what has the focus, as the browser's accessibility tree has it. */
async function focusName(devtools: CDPSession): Promise<string> {
	const { result } = await devtools.send('Runtime.evaluate', {
		expression: 'document.activeElement',
	});
	if (result.objectId === undefined) return '';
	try {
		const { nodes } = await devtools.send('Accessibility.getPartialAXTree', {
			objectId: result.objectId,
			fetchRelatives: false,
		});
		const name: unknown = nodes[0]?.name?.value;
		return typeof name === 'string' ? name : '';
	} finally {
		await devtools.send('Runtime.releaseObject', { objectId: result.objectId });
	}
}

/** Walks the d-pad from where the focus settled, as far as its budget of presses takes it. */
async function walkPad(page: Page, tab: TabWalk): Promise<Control[]> {
	await ask(page, 'restore');
	// Enough to walk from every control, each radio of a group too, and from where it starts.
	const budget = PRESSES_PER_CONTROL * (tab.controls.length + tab.stops.length + 1);
	return ask(page, 'pad', budget);
}

/** Lays the page out at the zoom's size and pixel ratio, as the browser does at 200%, and reads it. */
async function zoomIn(
	page: Page,
	devtools: CDPSession,
	device: BrowserContextOptions,
	zoom: Zoom,
): Promise<Awaited<ReturnType<Walker['zoom']>>> {
	await devtools.send('Emulation.setDeviceMetricsOverride', {
		width: zoom.width,
		height: zoom.height,
		deviceScaleFactor: zoom.deviceScaleFactor,
		mobile: device.isMobile ?? false,
	});
	await ask(page, 'calm', 2);
	return ask(page, 'zoom');
}

/**
 * Closes the top layer with Escape, opens it again with A from what opened it, and closes it with
 * B, as long as each does what it must. Where Escape asks first, a second Escape closes what asked,
 * and the layer stays, since only the player's answer leaves it.
 */
async function walkLayer(
	page: Page,
	opener: ElementHandle,
	{ opener: what, settled }: Pick<LayerWalk, 'opener' | 'settled'>,
): Promise<LayerWalk> {
	const after = async (press: () => Promise<void>) => {
		await press();
		await ask(page, 'calm', 2);
		return ask(page, 'layers', opener);
	};
	const escape = () => page.keyboard.press('Escape');
	await ask(page, 'restore');
	let layer: LayerWalk = { opener: what, settled, escape: await after(escape) };
	if (askedFirst(layer)) return { ...layer, again: await after(escape) };
	if (layerFindings(layer).length > 0) return layer;
	layer = { ...layer, a: await after(() => ask(page, 'press', 'a')) };
	if (layerFindings(layer).length > 0) return layer;
	return { ...layer, b: await after(() => ask(page, 'press', 'b')) };
}
