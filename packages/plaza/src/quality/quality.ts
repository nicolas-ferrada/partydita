// The plaza's quality: the ladder for its screen, the governor that moves along it, the player's
// setting and any cap, put together into the tier and resolution to draw at now.
import { createGovernor, type Governor, type Verdict } from './governor';
import { buildLadder, firstOf, rangeOf, type QualitySetting, type Rung } from './ladder';
import { lowerTier, type Tier } from './tiers';

export interface QualityOptions {
	/** The tier the governor starts on, on automatic. */
	readonly first: Tier;
	readonly setting: QualitySetting;
	/** The screen's pixel ratio: no rung draws sharper. */
	readonly screenRatio: number;
}

export interface Quality {
	/** The tier and the pixel ratio to draw at now. */
	readonly rung: Rung;
	/** Told of each frame drawn at full rate, at `now` in milliseconds: what it leads to. */
	frame(now: number): Verdict;
	/** Ignores the frames for a while from the next one: after a pause, a resize or a view change. */
	settle(): void;
	/**
	 * Draws as `setting` says from now on: on automatic, from where it is; on a fixed tier, from
	 * that tier's sharpest.
	 */
	set(setting: QualitySetting): void;
	/** Draws no better than `tier` until capped again, or with null, no longer capped. */
	cap(tier: Tier | null): void;
	/** Follows the screen's pixel ratio when it changes, as on another screen or a page zoom. */
	fit(screenRatio: number): void;
}

export function createQuality(options: QualityOptions): Quality {
	let { setting, screenRatio } = options;
	let cap: Tier | null = null;
	let ladder = buildLadder(screenRatio);
	const firstRange = rangeOf(ladder, setting, cap);
	let governor: Governor = createGovernor({
		rungs: ladder.length,
		start: setting === 'auto' ? firstOf(ladder, options.first) : firstRange.top,
		range: firstRange,
		mayGiveUp: true,
	});
	/** The rung of `tier` on the new ladder that draws closest to `pixelRatio`, and no sharper. */
	const nearest = (next: readonly Rung[], { tier, pixelRatio }: Rung): number => {
		const same = next.flatMap((rung, i) => (rung.tier === tier ? [i] : []));
		return (
			same.find((i) => (next[i]?.pixelRatio ?? 0) <= pixelRatio) ??
			same[same.length - 1] ??
			next.length - 1
		);
	};
	const rung = (): Rung => ladder[governor.rung] ?? { tier: 'low', pixelRatio: 1 };

	return {
		get rung() {
			return rung();
		},
		frame: (now) => governor.frame(now),
		settle: () => governor.settle(),
		set(next) {
			setting = next;
			const range = rangeOf(ladder, setting, cap);
			governor.limit(range);
			if (setting !== 'auto') governor.jump(range.top);
		},
		cap(next) {
			cap = next;
			governor.limit(rangeOf(ladder, setting, cap));
		},
		fit(next) {
			if (next === screenRatio) return;
			screenRatio = next;
			const now = rung();
			ladder = buildLadder(screenRatio);
			const range = rangeOf(ladder, setting, cap);
			const at = nearest(ladder, cap === null ? now : { ...now, tier: lowerTier(now.tier, cap) });
			governor = createGovernor({
				rungs: ladder.length,
				start: Math.min(Math.max(at, range.top), range.bottom),
				range,
				mayGiveUp: governor.mayGiveUp,
			});
		},
	};
}
