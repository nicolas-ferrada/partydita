// The soft bubbles that rise behind a game, as behind every screen of the production client: the
// same fourteen everywhere, each from a seed of its own, so every screen shows the same sky.
import { ACCENTS } from './palette';

/** One bubble: where it rises, how fast, how far along it starts, its size and its color. */
export interface Bubble {
	/** Across the screen, from its left, as a share of its width. */
	readonly x: number;
	/** How many times it crosses the screen each second. */
	readonly speed: number;
	/** How far along its rise it starts, as a share of it. */
	readonly offset: number;
	/** In CSS pixels. */
	readonly radius: number;
	readonly color: string;
}

export const BUBBLE_COUNT = 14;

/** A small seeded generator (mulberry32): the same numbers for the same seed, on every device. */
export function seeded(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let mixed = Math.imul(state ^ (state >>> 15), state | 1);
		mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
	};
}

export function bubbles(): readonly Bubble[] {
	return Array.from({ length: BUBBLE_COUNT }, (_, i) => {
		const random = seeded(i * 7919);
		return {
			x: random(),
			speed: 0.015 + random() * 0.03,
			offset: random(),
			radius: 18 + random() * 46,
			color: ACCENTS[i % ACCENTS.length] ?? ACCENTS[0],
		};
	});
}
