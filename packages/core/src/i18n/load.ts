// The texts of one locale, in two chunks of their own that come when the app asks for them, so that
// a page carries the language it shows and not the others, and its first screen waits only for the
// texts it can show: those that the chunks fetched after it show come after it.
import type { Locale } from './locale';
import type { FirstMessages, LaterMessages } from './messages';

const LOADERS: Readonly<Record<Locale, () => Promise<FirstMessages>>> = {
	en: async () => (await import('./en')).en,
	es: async () => (await import('./es')).es,
	pt: async () => (await import('./pt')).pt,
};

const LATER_LOADERS: Readonly<Record<Locale, () => Promise<LaterMessages>>> = {
	en: async () => (await import('./later/en')).enLater,
	es: async () => (await import('./later/es')).esLater,
	pt: async () => (await import('./later/pt')).ptLater,
};

/**
 * Fetches a locale's texts that the first screen waits for: rejected where they can't come, as with
 * no connection.
 */
export function loadMessages(locale: Locale): Promise<FirstMessages> {
	return LOADERS[locale]();
}

/** Fetches a locale's texts that come after the first screen: rejected where they can't come. */
export function loadLaterMessages(locale: Locale): Promise<LaterMessages> {
	return LATER_LOADERS[locale]();
}

/** The longest wait before the texts the first screen waits for are asked for again. */
export const RELOAD_MAX_MS = 8000;

/**
 * How long to wait before asking again for the texts the first screen waits for, after `failed`
 * failures in a row: a second, doubling each time, up to the longest wait.
 */
export function reloadIn(failed: number): number {
	return Math.min(1000 * 2 ** Math.max(0, failed - 1), RELOAD_MAX_MS);
}
