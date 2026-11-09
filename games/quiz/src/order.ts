// The order a player sees a question's options in, as the production client shuffles them: its own
// for each player and each question, the same every time, so that "it's B!" said aloud helps no
// one, and exactly the production client's, so that a player sees the same order in both clients.
// The letter and the color go with the place on screen; the answer sent is the option's index in
// the server's order. Presentation only: the server never sees it.

/** Park and Miller's modulus, 2^31 - 1: its products stay under 2^53, so they're exact here too. */
const MODULUS = 2_147_483_647;
const MULTIPLIER = 16_807;

/**
 * The server's index of the option at each place on screen, from the first, for the player `you`
 * and the question `index` of `count` options.
 */
export function displayOrder(you: string, index: number, count: number): readonly number[] {
	let seed = 7;
	// By UTF-16 code units, as the production client reads a string.
	const key = `${you}:${index}`;
	for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % MODULUS;
	seed = (seed % (MODULUS - 1)) + 1;
	const order = Array.from({ length: count }, (_, i) => i);
	for (let i = count - 1; i > 0; i--) {
		seed = (seed * MULTIPLIER) % MODULUS;
		const j = seed % (i + 1);
		[order[i], order[j]] = [order[j] ?? j, order[i] ?? i];
	}
	return order;
}
