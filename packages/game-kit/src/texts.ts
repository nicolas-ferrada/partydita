// A game's own texts: each game ships its keys in every language the app ships, from its own
// folder, and the app gives it a translation function over them in the language on screen. Its name,
// and its line on the Zapping's wheel, apart from them. And the texts of game-kit's own pieces, such as the header and the lobby's,
// which the app's dictionaries hold.
import type { Locale, MessageKey, TextArgs, TranslateArgs } from '@partydita/core';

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

/**
 * A game's name in every language the app ships, as a sentence says it. Each game ships it apart
 * from its texts, so that the app names a game that runs, or ran, without loading the game.
 */
export type GameName = { readonly [Each in Locale]: string };

/**
 * A game's line on the Zapping's wheel in every language the app ships, a hint at how it plays, as
 * the wheel shows it under the game's name. A game ships it beside its name, for the same reason,
 * and only a game a match can play a round of has one.
 */
export type WheelLine = { readonly [Each in Locale]: string };

/**
 * The keys of game-kit's own pieces' texts. They're the app's, in its dictionaries, as `ui`'s are:
 * game-kit is part of the app, and a game's own texts are the game's alone. The lobby's pieces say
 * who's in the room, and why the room refused one of its actions, its Start shows the keys that
 * press it as Play's does, the game's end offers sharing its result, says why the room didn't
 * play it again, as that the servers are full, asks whether the player plays with their family,
 * and says why a way to a room in another language went nowhere, in the words the app's own
 * screens use.
 */
export type KitKey = Extract<
	MessageKey,
	| `kit.${string}`
	| `scoreboard.${string}`
	| `lobby.${string}`
	| 'failure.retry'
	| 'failure.offline'
	| 'failure.wait'
	| 'failure.unexpected'
	| 'member.you'
	| 'member.host'
	| 'member.bot'
	| 'member.watching'
	| 'member.away'
	| 'member.removeBot'
	| 'member.level'
	| 'member.levelLabel'
	| 'avatar.label'
	| 'share.share'
	| 'family.title'
	| 'family.invite'
	| 'family.close'
	| 'room.serversFull'
	| 'bar.keyEnter'
	| 'bar.keyPad'
>;

/**
 * The translation function of game-kit's own pieces, in the language on screen, which a game hands
 * to them. In a component, a text read through it follows a switch of language at once.
 */
export type KitTranslate = <Key extends KitKey>(key: Key, ...args: TranslateArgs<Key>) => string;
