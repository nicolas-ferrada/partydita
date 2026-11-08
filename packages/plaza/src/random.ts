// A seeded source of chance, so whatever the plaza leaves to chance can be replayed and tested.

/** A number in [0, 1), as from Math.random, but from a sequence its seed decides. */
export type Random = () => number;

/** Mulberry32: tiny, fast and plenty for where a walker strolls or when an avatar blinks. */
export function createRandom(seed: number): Random {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * A seed from `text`, the same for the same text on every device: FNV-1a over its UTF-16 code
 * units, so that a member's id gives their look wherever the plaza draws them.
 */
export function seedFrom(text: string): number {
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		hash ^= text.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}
	return hash >>> 0;
}

/** A number in [min, max). */
export const between = (random: Random, min: number, max: number): number =>
	min + random() * (max - min);

/** One of `items`, which must not be empty. */
export function pick<T>(random: Random, items: readonly T[]): T {
	const item = items[Math.floor(random() * items.length)];
	if (item === undefined) throw new Error('Nothing to pick from');
	return item;
}
