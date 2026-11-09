// The order a player sees a question's options in, as the production client shuffles them: the same
// for a player and a question every time, and different between players, so that "it's B!" said
// aloud helps no one. It's only how the screen lays them out: the server's order is the one every
// index in the views and the answer refers to.

/** A prime, 2^31 − 1: the Park–Miller generator's modulus. */
const MODULUS = 2_147_483_647;

/** The Park–Miller generator's multiplier. */
const MULTIPLIER = 16_807;

/**
 * The order `player` sees question `index`'s `count` options in: by place on screen, from the first,
 * the option's index in the server's order. The production client's own, bit for bit: a hash of
 * "{player}:{index}" by its UTF-16 units seeds a Park–Miller generator, which shuffles the places
 * from the last. Every product stays under 2^53, so a JavaScript number computes what its integers
 * do.
 */
export function optionOrder(player: string, index: number, count: number): number[] {
	const seed = `${player}:${index}`;
	let hash = 7;
	for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % MODULUS;
	let state = (hash % (MODULUS - 1)) + 1;
	const order = Array.from({ length: count }, (_, i) => i);
	for (let i = count - 1; i > 0; i--) {
		state = (state * MULTIPLIER) % MODULUS;
		const j = state % (i + 1);
		[order[i], order[j]] = [order[j] ?? j, order[i] ?? i];
	}
	return order;
}
