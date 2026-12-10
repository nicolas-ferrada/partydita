// The simulation's randomness: SplitMix32, integers only. Every microgame of a game draws from a
// seed of its own, made from the game's seed, the block and the microgame's place in it.

/** SplitMix32 from [seed]: each call gives the next unsigned 32-bit integer. */
export function splitmix32(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x9e3779b9) >>> 0;
		let z = state;
		z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
		z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
		return (z ^ (z >>> 15)) >>> 0;
	};
}

/** The seed of microgame [i] (from 0) of [block] (from 1), in a game of [seed]. */
export function seedOf(seed: number, block: number, i: number): number {
	const mixed = (seed ^ Math.imul(block, 0x85ebca6b) ^ Math.imul(i + 1, 0xc2b2ae35)) >>> 0;
	return splitmix32(mixed)();
}

/** An integer from [lo] to [hi], both included, from [next]. */
export function between(next: () => number, lo: number, hi: number): number {
	return lo + (next() % (hi - lo + 1));
}
