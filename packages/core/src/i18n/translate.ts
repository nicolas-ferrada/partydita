// Turns a key and its parameters into the text of a locale, from that locale's texts.
import type { Locale } from './locale';
import type { English, MessageKey, Messages } from './messages';

/** The parameter names in a text, such as 'platform' in 'Running in {platform}'. */
type ParamNames<Text extends string> = Text extends `${string}{${infer Name}}${infer Rest}`
	? Name | ParamNames<Rest>
	: never;

/** A text's parameters, by name. */
export type TextParams = Readonly<Record<string, string | number>>;

/**
 * What a text takes besides: nothing without parameters, or a value for each one. A text not known
 * exactly, as any of a game's texts is to the app that hosts it, may take any.
 */
export type TextArgs<Text extends string> = string extends Text
	? [params?: TextParams]
	: [ParamNames<Text>] extends [never]
		? []
		: [params: Readonly<Record<ParamNames<Text>, string | number>>];

/** What `t` takes after a key: nothing for a text without parameters, or a value for each one. */
export type TranslateArgs<Key extends MessageKey> = Key extends MessageKey
	? TextArgs<English[Key]>
	: never;

export type Translate = <Key extends MessageKey>(key: Key, ...args: TranslateArgs<Key>) => string;

const PARAM = /\{(\w+)\}/g;

/**
 * Fills in a text's parameters, writing a number `numbers`' way. A parameter left without a value
 * stays as {name}, so a test or a player sees it, rather than the text silently losing a word.
 */
export function fillText(
	text: string,
	params: TextParams | undefined,
	numbers: Intl.NumberFormat,
): string {
	return text.replace(PARAM, (placeholder, name: string) => {
		const value = params?.[name];
		if (value === undefined) return placeholder;
		return typeof value === 'number' ? numbers.format(value) : value;
	});
}

/**
 * The translation function of a locale, over its texts: all of them, or the first screen's alone
 * while those that come after it are on their way. A number parameter is written the locale's way,
 * by `numbers` where it's given, made ahead. A text that isn't there yet is empty, which no screen
 * shows: one that shows a text that comes later is drawn only once those texts are there.
 */
export function translatorOf(
	locale: Locale,
	messages: Partial<Messages>,
	numbers: Intl.NumberFormat = new Intl.NumberFormat(locale),
): Translate {
	return (key, ...args) => {
		const text = messages[key];
		return text === undefined ? '' : fillText(text, args[0], numbers);
	};
}
