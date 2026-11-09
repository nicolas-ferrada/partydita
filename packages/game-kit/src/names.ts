// A list of players' names joined for a sentence.

/** Names as a sentence lists them: "Ana, Beto and Caro", with the language's `and`. */
export function namesList(names: readonly string[], and: string): string {
	if (names.length < 2) return names.join('');
	return `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1) ?? ''}`;
}
