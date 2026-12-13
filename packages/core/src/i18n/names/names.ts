// Each language's name in its own language, apart from its texts: a switch names every language,
// so that a player finds theirs whatever the current one is, while only the texts of the one on
// screen have come. So does the way to a room in it, which a player who doesn't read the language on
// screen must find too.
import type { Locale } from '../locale';
import { en } from './en';
import { es } from './es';
import { pt } from './pt';

/** A language's name in its own language. */
export interface LocaleNames {
	/** In full, as a choice of language says it. */
	readonly name: string;
	/** Shortly, as a small switch shows it, at the start of its full name. */
	readonly short: string;
	/**
	 * The way to a public room in it, as a public room's lobby, whose language never changes, offers
	 * it: "Go to a room in English".
	 */
	readonly goTo: string;
}

const NAMES: Readonly<Record<Locale, LocaleNames>> = { en, es, pt };

/** A locale's name in its own language, as a language switch shows it. */
export function localeName(locale: Locale): string {
	return NAMES[locale].name;
}

/** A locale's short name in its own language, as a small language switch shows it. */
export function localeShortName(locale: Locale): string {
	return NAMES[locale].short;
}

/** The way to a public room in a locale, in its own language, as a public room's lobby offers it. */
export function localeGoTo(locale: Locale): string {
	return NAMES[locale].goTo;
}
