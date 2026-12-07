// A card for the fake games the tests list in a registry: its line in every language and a scene of
// one shape, which tell the client nothing of any game.
import type { GameCard } from '@partydita/game-kit/card';

/** A fake game's card, its line `en` in English, and marked as the Spanish one in Spanish. */
export function fakeCard(en = 'A game to test'): GameCard {
	return {
		line: { en, es: `[es] ${en}`, pt: `[pt] ${en}` },
		color: 'lilac',
		scene: '<circle cx="60" cy="60" r="30" fill="#fff"/>',
	};
}
