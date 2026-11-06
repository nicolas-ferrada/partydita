// The quality ladder: every tier and resolution the plaza can draw at on a screen, best first, and
// the part of it that a setting lets the governor use.
import { lowerTier, PIXEL_RATIO_STEP, TIER_ORDER, TIERS, type Tier } from './tiers';

/** One step of the ladder: a tier, at a pixel ratio. */
export interface Rung {
	readonly tier: Tier;
	readonly pixelRatio: number;
}

/** What the plaza is asked to draw at: picked by the governor, or one tier held fixed. */
export type QualitySetting = 'auto' | Tier;

/** The rungs the governor may use, as indices into the ladder, `top` the best. */
export interface Range {
	readonly top: number;
	readonly bottom: number;
}

/**
 * The ladder on a screen of `screenRatio`: each tier in turn, best first, from its sharpest
 * resolution down by PIXEL_RATIO_STEP to its least sharp. None is sharper than the screen, and a
 * tier never repeats a resolution, so every rung draws differently from the one before it.
 */
export function buildLadder(screenRatio: number): Rung[] {
	const rungs: Rung[] = [];
	for (const tier of TIER_ORDER) {
		const { most, least } = TIERS[tier].pixelRatio;
		for (let step = 0; most - step * PIXEL_RATIO_STEP >= least; step++) {
			const pixelRatio = Math.min(most - step * PIXEL_RATIO_STEP, screenRatio);
			const last = rungs[rungs.length - 1];
			if (last?.tier === tier && last.pixelRatio === pixelRatio) continue;
			rungs.push({ tier, pixelRatio });
		}
	}
	return rungs;
}

/** The first rung of `tier`, its sharpest. Every tier has at least one. */
export function firstOf(ladder: readonly Rung[], tier: Tier): number {
	return ladder.findIndex((rung) => rung.tier === tier);
}

function lastOf(ladder: readonly Rung[], tier: Tier): number {
	for (let i = ladder.length - 1; i >= 0; i--) if (ladder[i]?.tier === tier) return i;
	return -1;
}

/**
 * The rungs `setting` lets the governor use, none above `cap`'s tier: every rung on automatic, or
 * one tier's own. A cap below a fixed tier holds the cap's tier instead.
 */
export function rangeOf(ladder: readonly Rung[], setting: QualitySetting, cap: Tier | null): Range {
	if (setting === 'auto') {
		return { top: cap === null ? 0 : firstOf(ladder, cap), bottom: ladder.length - 1 };
	}
	const tier = cap === null ? setting : lowerTier(setting, cap);
	return { top: firstOf(ladder, tier), bottom: lastOf(ladder, tier) };
}
