// The other games as the app hands them to a game and its lobby, from the registry's names and wheel
// lines alone, so that no game is loaded to name it: any game's name by its id, and the games a
// Zapping match can play a round of, each read in the language on screen as it switches.
import type { Locale } from '@partydita/core';
import type { OtherGames, RoundGame } from '@partydita/game-kit';
import { gameNameOf, listedGames, type GameRegistry } from './registry';

/** The games `registry` lists, by name, in the language `locale` says on every call. */
export function otherGames(registry: GameRegistry, locale: () => Locale): OtherGames {
	const rounds = listedGames(registry).flatMap(({ id, entry: { name, wheel } }): RoundGame[] =>
		wheel ? [{ id, name: () => name[locale()], line: () => wheel[locale()] }] : [],
	);
	return {
		name: (id) => gameNameOf(registry, id)?.[locale()] ?? null,
		rounds,
	};
}
