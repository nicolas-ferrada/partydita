// A game's own texts: each game ships its keys in every language the app ships, from its own
// folder, and the app gives it a translation function over them in the language on screen.
import type { Locale, TextArgs } from '@partydita/core';

/** A game's texts in one language, by its own keys. A {name} in a text is a parameter. */
export type GameTexts = Readonly<Record<string, string>>;

/** A translation of a game's English texts: exactly its keys, each with a text. */
export type GameTranslation<English extends GameTexts> = Readonly<Record<keyof English, string>>;

/**
 * A game's texts in every language the app ships. English defines its keys, each typed as its
 * exact string (`as const`), so that a text's parameters can be read off it, and every other
 * language has exactly those keys.
 */
export type GameLocales<English extends GameTexts> = { readonly en: English } & {
	readonly [Other in Exclude<Locale, 'en'>]: GameTranslation<English>;
};

/**
 * The game's translation function, in the language on screen: one of its keys, and a value for
 * each parameter of its English text. A number is written the language's way. In a component, a
 * text read through it follows a switch of language at once.
 */
export type GameTranslate<English extends GameTexts> = <Key extends keyof English & string>(
	key: Key,
	...args: TextArgs<English[Key]>
) => string;
