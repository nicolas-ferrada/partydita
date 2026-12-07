// The texts of one locale, each a chunk of its own that comes when the app asks for it, so that a
// page carries the language it shows and not the others.
import type { Locale } from './locale';
import type { Messages } from './messages';

const LOADERS: Readonly<Record<Locale, () => Promise<Messages>>> = {
	en: async () => (await import('./en')).en,
	es: async () => (await import('./es')).es,
	pt: async () => (await import('./pt')).pt,
};

/** Fetches a locale's texts: rejected where they can't come, as with no connection. */
export function loadMessages(locale: Locale): Promise<Messages> {
	return LOADERS[locale]();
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
