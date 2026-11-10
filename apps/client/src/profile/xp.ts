// The XP toward the next level, as the bar and its line show it: how full the bar is, from the XP
// into the level and the XP it needs as the server sent them, never from the total; how it fills
// from where it was, as the production client's does; and its line, "15/60 XP · 45 XP to level 8".
import { EASE } from '@partydita/game-kit/motion';
import type { ProfileLevel } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';

/** Where a level stands, as the server sends it on a profile and after a game. */
export type LevelXp = Pick<ProfileLevel, 'level' | 'into' | 'needed'>;

/** How long the bar takes to fill from where it was, in milliseconds, as the production client's. */
export const FILL_MS = 900;

/** How full the bar is, from 0 to 1: empty where the level needs nothing. */
export function xpFill(into: number, needed: number): number {
	if (!(needed > 0)) return 0;
	return Math.min(1, Math.max(0, into / needed));
}

/** Where the fill is drawn, `fill` of the way full: slid in from the bar's left, as a whole. */
export function fillTransform(fill: number): string {
	// To the thousandth of a percent, and never "-0%".
	return `translateX(${Math.round((fill - 1) * 100_000) / 1000 || 0}%)`;
}

/** How the bar fills from where it was to where it is. */
export interface FillMotion {
	readonly frames: Keyframe[];
	readonly timing: KeyframeAnimationOptions;
}

/**
 * How the bar fills from `was`, the XP into the level it showed before, to where `level` is: none
 * with less motion, where it wasn't told where it was, or where that's as full or fuller, since a
 * bar never empties toward its XP. The level's own `into` is drawn at once then.
 */
export function fillMotion(
	was: number | undefined,
	level: Pick<LevelXp, 'into' | 'needed'>,
	less: boolean,
): FillMotion | null {
	if (less || was === undefined) return null;
	const from = xpFill(was, level.needed);
	const to = xpFill(level.into, level.needed);
	if (from >= to) return null;
	return {
		frames: [{ transform: fillTransform(from) }, { transform: fillTransform(to) }],
		timing: { duration: FILL_MS, easing: EASE.outCubic },
	};
}

/** "15/60 XP": the XP into the level, of the XP it needs. */
export function xpOf(i18n: Pick<I18n, 't'>, level: Pick<LevelXp, 'into' | 'needed'>): string {
	return i18n.t('profile.xp', { into: level.into, needed: level.needed });
}

/** "45 XP to level 8": what's left to the next level, or nothing where nothing is. */
export function xpToNext(i18n: Pick<I18n, 't'>, level: LevelXp): string | undefined {
	const left = level.needed - level.into;
	const next = level.level + 1;
	if (left <= 0) return undefined;
	return left === 1
		? i18n.t('profile.xpToNextOne', { level: next })
		: i18n.t('profile.xpToNext', { left, level: next });
}

/** "15/60 XP · 45 XP to level 8", the bar's line. */
export function xpLine(i18n: Pick<I18n, 't'>, level: LevelXp): string {
	const left = xpToNext(i18n, level);
	return left === undefined ? xpOf(i18n, level) : `${xpOf(i18n, level)} · ${left}`;
}
