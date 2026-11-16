// The plaza's quality tiers, the one place their values live: how sharp each draws, and which of
// the shadows, the ink outlines, the avatars and a dressing of the table's props it keeps.
import type { Device } from '@partydita/core';

export type Tier = 'high' | 'medium' | 'low';

/** The tiers, best first: the order the governor steps down through. */
export const TIER_ORDER: readonly Tier[] = ['high', 'medium', 'low'];

export interface TierSettings {
	/**
	 * The pixel ratios it draws at, never above the screen's own: from the sharpest, where it
	 * starts, down to the least sharp, before the next tier takes over.
	 */
	readonly pixelRatio: { readonly most: number; readonly least: number };
	/** The sun's shadow. */
	readonly shadows: boolean;
	/** The ink outline around everything, the plaza's and the avatars'. */
	readonly outlines: boolean;
	/** The most avatars drawn, the local player's always among them. */
	readonly avatars: number;
	/** A dressing of the table drawn whole, or kept to its few props. */
	readonly dressing: 'whole' | 'few';
}

// Phones look blurry at 1× and gain nothing visible past 2×, which costs four times the pixels, so
// no tier draws above 2× and only the last step of the low tier draws at 1×. The shadows go first
// and the ink outline last: the outline is the cozy look's, and a plaza without it still beats no
// plaza at all.
export const TIERS: Readonly<Record<Tier, TierSettings>> = {
	high: {
		pixelRatio: { most: 2, least: 1.5 },
		shadows: true,
		outlines: true,
		avatars: Number.POSITIVE_INFINITY,
		dressing: 'whole',
	},
	medium: {
		pixelRatio: { most: 1.5, least: 1.25 },
		shadows: false,
		outlines: true,
		avatars: 24,
		dressing: 'whole',
	},
	low: {
		pixelRatio: { most: 1.25, least: 1 },
		shadows: false,
		outlines: false,
		avatars: 12,
		dressing: 'few',
	},
};

/** The lower of two tiers. */
export const lowerTier = (a: Tier, b: Tier): Tier =>
	TIER_ORDER.indexOf(a) >= TIER_ORDER.indexOf(b) ? a : b;

/** How far one step of the resolution goes, in pixel ratio. */
export const PIXEL_RATIO_STEP = 0.25;

// A low-end phone, the A24, held 80 fps at 2× with 36 avatars inside Discord, so phones start on
// the high tier too, and the governor steps a slower one down.
export const FIRST_TIER: Readonly<Record<Device, Tier>> = { desktop: 'high', mobile: 'high' };

// A device that draws on the CPU, as Discord does with hardware acceleration off, held the whole
// plaza at 24 fps, so it starts on the low tier rather than step down to it through slow frames.
const SOFTWARE_FIRST_TIER: Tier = 'low';

/** The tier the governor starts on: the kind of device's, or the low one where it draws on the CPU. */
export const firstTier = (device: Device, software: boolean): Tier =>
	software ? SOFTWARE_FIRST_TIER : FIRST_TIER[device];

/**
 * Whether the plaza compiles the other tiers' programs ahead of a switch. Not where it draws on the
 * CPU: compiling there runs on the CPU too and stalls the page, and a plaza that starts on the low
 * tier there rarely climbs. A tier it reaches anyway is compiled when it's reached.
 */
export const warmsOtherTiers = (software: boolean): boolean => !software;
