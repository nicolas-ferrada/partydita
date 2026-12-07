// The readout's translation function, over its own texts, in a language: they're the test build's
// alone, so they come with the readout's chunk rather than in the app's dictionaries, which the
// entry carries.
import { fillText, type Locale, type TextArgs } from '@partydita/core';
import { en } from './texts/en';
import { es } from './texts/es';
import { pt } from './texts/pt';

type English = typeof en;

export type ReadoutKey = keyof English;

/** A text of the readout's, with a value for each of its parameters. */
export type Say = <Key extends ReadoutKey>(key: Key, ...args: TextArgs<English[Key]>) => string;

export const READOUT_TEXTS: Readonly<Record<Locale, Readonly<Record<ReadoutKey, string>>>> = {
	en,
	es,
	pt,
};

/** The readout's translation function in `locale`, which writes a number the language's way. */
export function readoutTranslator(locale: Locale): Say {
	const texts = READOUT_TEXTS[locale];
	const numbers = new Intl.NumberFormat(locale);
	return (key, ...args) => fillText(texts[key], args[0], numbers);
}
