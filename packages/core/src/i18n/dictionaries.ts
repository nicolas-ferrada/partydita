// Every locale's texts at once, as tests and the build's tools read them. The app never imports
// these: a page loads the texts of the language on screen alone (load.ts), and the size check fails
// if the entry carries any locale's.
import { en } from './en';
import { es } from './es';
import type { Locale } from './locale';
import type { Messages } from './messages';
import { pt } from './pt';
import { translatorOf, type Translate } from './translate';

export const MESSAGES: Readonly<Record<Locale, Messages>> = { en, es, pt };

/** The translation function of a locale, its texts at hand. */
export function translator(locale: Locale): Translate {
	return translatorOf(locale, MESSAGES[locale]);
}
