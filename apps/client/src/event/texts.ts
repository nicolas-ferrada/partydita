// An event's page's texts, in the event's language: whoever plays reads the questions in it, so the
// page speaks it too, whatever the phone's.
import {
	DEFAULT_LOCALE,
	fillText,
	LOCALES,
	matchLocale,
	type Locale,
	type TextArgs,
} from '@partydita/core';
import { en } from './texts/en';
import { es } from './texts/es';
import { pt } from './texts/pt';

type English = typeof en;
export type EventKey = keyof English;

/** The keys of the texts that take no parameter, which a value may name. */
export type PlainKey = {
	[Key in EventKey]: TextArgs<English[Key]> extends [] ? Key : never;
}[EventKey];

export const EVENT_TEXTS: Readonly<Record<Locale, Readonly<Record<EventKey, string>>>> = {
	en,
	es,
	pt,
};

/** A text of the page, filled in: a number is written the language's way. */
export type EventTranslate = <Key extends EventKey>(
	key: Key,
	...args: TextArgs<English[Key]>
) => string;

export interface EventLanguage {
	readonly locale: Locale;
	readonly t: EventTranslate;
}

/** The page's language for an event's, or English where the app doesn't carry it. */
export function eventLanguage(tag: string): EventLanguage {
	const locale = matchLocale(tag, LOCALES) ?? DEFAULT_LOCALE;
	const texts = EVENT_TEXTS[locale];
	const numbers = new Intl.NumberFormat(locale);
	return { locale, t: (key, ...args) => fillText(texts[key], args[0], numbers) };
}

/** What the page speaks before it knows the event's language: the browser's, of the app's. */
export function browserLanguage(languages: readonly string[]): EventLanguage {
	const known = languages.map((tag) => matchLocale(tag, LOCALES)).find(Boolean);
	return eventLanguage(known ?? DEFAULT_LOCALE);
}
