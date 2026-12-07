// The player's locale pick, remembered on the device through the platform's storage.
import { matchLocale, type Locale } from './locale';
import type { Platform } from '../platform';

export const LOCALE_KEY = 'locale';

/**
 * The locale the player picked on this device, if any and if it's one of the `offered`: one the app
 * no longer carries, or this build doesn't offer, is none.
 */
export function savedLocale(
	storage: Platform['storage'],
	offered: readonly Locale[],
): Locale | undefined {
	if (!storage.available) return undefined;
	const saved = storage.get(LOCALE_KEY);
	return saved === undefined ? undefined : matchLocale(saved, offered);
}

/** Remembers the player's pick. A device that can't store it forgets it, and nothing breaks. */
export function saveLocale(storage: Platform['storage'], locale: Locale): void {
	if (storage.available) storage.set(LOCALE_KEY, locale);
}
