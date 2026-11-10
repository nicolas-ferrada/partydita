// The ring a player's rank draws around their avatar, as the production client draws it: each rank
// after the first in its own colors, the first in none.
import { rankOf, type Rank } from '@partydita/protocol';

/**
 * Each rank's colors, swept around the ring clockwise from its right. A rank missing here, as the
 * first one, or one added after this version, draws no ring.
 */
export const RANK_RINGS: Readonly<Partial<Record<Rank, readonly string[]>>> = {
	silver: ['#F4F6F9', '#9AA5B1', '#E3E8EE', '#7D8894', '#F4F6F9'],
	gold: ['#FFF1B8', '#E0A526', '#FFD166', '#B9811A', '#FFF1B8'],
	platinum: ['#E6FFFB', '#5FC9C0', '#B9F3EE', '#3E9E96', '#E6FFFB'],
	diamond: ['#E0F7FF', '#4CC9F0', '#B388FF', '#FF5DA2', '#E0F7FF'],
};

/** A ring: its colors, and how wide it is, in CSS pixels. */
export interface Ring {
	readonly colors: readonly string[];
	readonly width: number;
}

/**
 * The ring around the avatar, `size` pixels wide, of a player at `level`, if their rank has one. It
 * takes its width from the avatar, inside it, so that a ringed avatar is as big as any other.
 */
export function ringOf(level: number | undefined, size: number): Ring | undefined {
	const colors = level === undefined ? undefined : RANK_RINGS[rankOf(level)];
	return colors && { colors, width: Math.min(6, Math.max(2, size * 0.09)) };
}
