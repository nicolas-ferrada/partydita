// The devices the check runs the page as: a low-end phone, its processor and network throttled,
// and a desktop at full speed.
import type { BrowserContextOptions } from 'playwright-core';

/** A network as Chrome emulates it, request by request. */
export interface Network {
	/** Milliseconds added to every request. */
	readonly latency: number;
	/** Bytes a second. */
	readonly download: number;
	readonly upload: number;
}

export interface Profile {
	readonly name: string;
	readonly device: BrowserContextOptions;
	/** How many times slower the page's processor runs than the machine's: 1 at full speed. */
	readonly cpu: number;
	/** The network, or none for the machine's own. */
	readonly network?: Network;
}

const kbps = (kilobits: number): number => (kilobits * 1000) / 8;

/**
 * A slow mobile network, as Lighthouse's mobile profile has it: 150 ms, 1.6 Mbps down and 750 kbps
 * up. Chrome adds the time to each request, so a real network's handshakes come on top.
 */
export const SLOW_MOBILE: Network = { latency: 150, download: kbps(1600), upload: kbps(750) };

// In English, whatever the machine's language, so that the check finds the controls by their names.
const LOCALE = 'en-US';

/** A phone, its screen as the CSP check opens Discord's on one. */
export const PHONE: BrowserContextOptions = {
	locale: LOCALE,
	viewport: { width: 390, height: 844 },
	deviceScaleFactor: 3,
	isMobile: true,
	hasTouch: true,
};

/** A desktop, its window as a computer's at 1280×720, laid out as a computer, the plaza in a column. */
export const DESKTOP: BrowserContextOptions = {
	locale: LOCALE,
	viewport: { width: 1280, height: 720 },
};

/**
 * The profiles the page loads on, cold: a low-end phone, with its processor 4 and 6 times slower
 * than the machine's, as low-end phones run against a fast computer's, on a slow mobile network,
 * and a desktop at full speed. The load budgets hold on the phone.
 */
export const LOAD_PROFILES: readonly (Profile & { readonly budgeted: boolean })[] = [
	{ name: 'Phone, CPU 4x slower', device: PHONE, cpu: 4, network: SLOW_MOBILE, budgeted: true },
	{ name: 'Phone, CPU 6x slower', device: PHONE, cpu: 6, network: SLOW_MOBILE, budgeted: true },
	{ name: 'Desktop, full speed', device: DESKTOP, cpu: 1, budgeted: false },
];

/** The phone as the check times its chunks' mounts: slow, but on the machine's own network. */
export const CHUNK_CPU = 4;
