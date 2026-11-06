// The locales the app ships, and which one a player gets.

export const LOCALES = ['es', 'en'] as const;

export type Locale = (typeof LOCALES)[number];

/** The locale when nothing names one the app has. */
export const DEFAULT_LOCALE: Locale = 'en';

/** Where a player's locale can come from, best first. */
export interface LocaleSources {
	/** The player's own pick, saved on the device. */
	readonly saved: string | undefined;
	/** What the platform reports for the player. */
	readonly platform: string | undefined;
	/** The browser's languages, in its order of preference. */
	readonly browser: readonly string[];
}

/** The first locale the app has among the sources, or English. */
export function pickLocale({ saved, platform, browser }: LocaleSources): Locale {
	for (const tag of [saved, platform, ...browser]) {
		const locale = tag === undefined ? undefined : matchLocale(tag);
		if (locale) return locale;
	}
	return DEFAULT_LOCALE;
}

/**
 * The locale the app has for a language tag, matched by its language alone: es-CL and es-419 are
 * Spanish. Platforms write tags as en-US or en_US, in any case.
 */
export function matchLocale(tag: string): Locale | undefined {
	const language = tag.trim().toLowerCase().split(/[-_]/)[0];
	return LOCALES.find((locale) => locale === language);
}
