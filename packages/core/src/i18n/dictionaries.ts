// Every locale's texts at once, as tests and the build's tools read them. The app never imports
// these: a page loads the texts of the language on screen alone, the first screen's and then the
// rest (load.ts), and the size check fails if the entry carries any locale's.
import { en } from './en';
import { es } from './es';
import { enLater } from './later/en';
import { esLater } from './later/es';
import { ptLater } from './later/pt';
import type { Locale } from './locale';
import type { FirstMessages, LaterMessages, Messages } from './messages';
import { pt } from './pt';
import { translatorOf, type Translate } from './translate';

/** Each locale's texts that the first screen waits for. */
export const FIRST_MESSAGES: Readonly<Record<Locale, FirstMessages>> = { en, es, pt };

/** Each locale's texts that come after the first screen. */
export const LATER_MESSAGES: Readonly<Record<Locale, LaterMessages>> = {
	en: enLater,
	es: esLater,
	pt: ptLater,
};

/** Each locale's texts, both parts. */
export const MESSAGES: Readonly<Record<Locale, Messages>> = {
	en: { ...en, ...enLater },
	es: { ...es, ...esLater },
	pt: { ...pt, ...ptLater },
};

/** The translation function of a locale, its texts at hand. */
export function translator(locale: Locale): Translate {
	return translatorOf(locale, MESSAGES[locale]);
}
