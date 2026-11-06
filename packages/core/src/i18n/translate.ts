// Turns a key and its parameters into the text of a locale.
import { en } from './en';
import { es } from './es';
import type { Locale } from './locale';
import type { English, MessageKey, Messages } from './messages';

export const MESSAGES: Readonly<Record<Locale, Messages>> = { en, es };

/** The parameter names in a text, such as 'platform' in 'Running in {platform}'. */
type ParamNames<Text extends string> = Text extends `${string}{${infer Name}}${infer Rest}`
	? Name | ParamNames<Rest>
	: never;

/** What `t` takes after a key: nothing for a text without parameters, or a value for each one. */
export type TranslateArgs<Key extends MessageKey> = Key extends MessageKey
	? [ParamNames<English[Key]>] extends [never]
		? []
		: [params: Readonly<Record<ParamNames<English[Key]>, string | number>>]
	: never;

export type Translate = <Key extends MessageKey>(key: Key, ...args: TranslateArgs<Key>) => string;

const PARAM = /\{(\w+)\}/g;

/**
 * The translation function of a locale. A number parameter is written the locale's way. A
 * parameter left without a value stays as {name}, so a test or a player sees it, rather than the
 * text silently losing a word.
 */
export function translator(locale: Locale): Translate {
	const messages = MESSAGES[locale];
	const numbers = new Intl.NumberFormat(locale);
	return (key, ...args) => {
		const params: Readonly<Record<string, string | number>> | undefined = args[0];
		return messages[key].replace(PARAM, (placeholder, name: string) => {
			const value = params?.[name];
			if (value === undefined) return placeholder;
			return typeof value === 'number' ? numbers.format(value) : value;
		});
	};
}

/** A locale's name in its own language, as a language switch shows it. */
export function localeName(locale: Locale): string {
	return MESSAGES[locale]['language.name'];
}
