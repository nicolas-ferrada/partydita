// A physical keyboard while the player risks the word, as the production client takes it: a letter
// of the alphabet not asked yet goes into the next hidden tile, Backspace erases the last one, and
// Enter sends the word once every hidden tile is filled. It never asks for a letter: a stray key
// mustn't. Unlike the production client, an accented key types its plain letter, as the server
// would read it, and ñ stays ñ where the alphabet has it. Shortcuts and a word being composed are
// left alone.

/** What the screen reads of a key going down. */
export interface KeyPress {
	readonly key: string;
	readonly ctrlKey: boolean;
	readonly metaKey: boolean;
	readonly altKey: boolean;
	readonly isComposing: boolean;
}

/** What a key does to the word risked. */
export type Typed =
	| { readonly kind: 'letter'; readonly letter: string }
	| { readonly kind: 'erase' }
	| { readonly kind: 'send' };

/**
 * The alphabet's letter a key types, lowercase, or null: as it is where the alphabet has it, and
 * without its accent otherwise, so that "á" types "a" and, where the alphabet has no ñ, "ñ" types
 * "n". A key's name, as "Shift", is no letter.
 */
export function foldLetter(alphabet: string, key: string): string | null {
	const letters = [...alphabet];
	const typed = key.normalize('NFC').toLowerCase();
	if ([...typed].length !== 1) return null;
	if (letters.includes(typed)) return typed;
	const plain = typed.normalize('NFD').replace(/\p{M}/gu, '');
	return [...plain].length === 1 && letters.includes(plain) ? plain : null;
}

/**
 * What a key does while the word is risked, or null where it does nothing here: a combination with
 * Ctrl, Cmd or Alt, a key of a word being composed, a letter already asked, which no hidden tile can
 * hold, or Enter while tiles are still empty or another control has the focus, which takes it.
 */
export function typedKey(
	press: KeyPress,
	at: {
		readonly alphabet: string;
		readonly guessed: readonly string[];
		/** Every hidden tile has its letter. */
		readonly full: boolean;
		/** A control other than the game's keys has the focus. */
		readonly controlFocused: boolean;
	},
): Typed | null {
	if (press.ctrlKey || press.metaKey || press.altKey || press.isComposing) return null;
	if (press.key === 'Backspace') return { kind: 'erase' };
	if (press.key === 'Enter') return at.full && !at.controlFocused ? { kind: 'send' } : null;
	const letter = foldLetter(at.alphabet, press.key);
	return letter === null || at.guessed.includes(letter) ? null : { kind: 'letter', letter };
}
