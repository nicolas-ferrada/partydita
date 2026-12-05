// A list of players' names joined for a sentence. Its own module, with nothing else of game-kit, so
// that the app joins the last game's winners as a game's podium does, without drawing a game.

/** Names as a sentence lists them: "Ana, Beto and Caro", with the language's `and`. */
export function namesList(names: readonly string[], and: string): string {
	if (names.length < 2) return names.join('');
	return `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1] ?? ''}`;
}
