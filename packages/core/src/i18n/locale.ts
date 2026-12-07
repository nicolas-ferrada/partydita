// The locales the app carries, the ones a build offers, and which one a player gets.

/**
 * Every locale the app carries: each one has every text a player sees, as the types and the tests
 * require. A build offers Spanish and English always, and another only where its settings name it
 * (`offeredLocales`), so that a language can be complete before players are offered it.
 */
export const LOCALES = ['es', 'en', 'pt'] as const;

export type Locale = (typeof LOCALES)[number];

/** The locale when nothing names one the build offers. */
export const DEFAULT_LOCALE: Locale = 'en';

/** The locales every build offers. */
const ALWAYS_OFFERED: readonly Locale[] = ['es', 'en'];

/**
 * The locales a build offers, in the app's order: Spanish and English, and each other one the app
 * carries that `extra` names, a list of codes split by commas, as a build's setting writes it
 * ("pt"). A code the app doesn't carry is left out.
 */
export function offeredLocales(extra: string | undefined): readonly Locale[] {
	const named = new Set((extra ?? '').split(',').map((code) => code.trim().toLowerCase()));
	return LOCALES.filter((locale) => ALWAYS_OFFERED.includes(locale) || named.has(locale));
}

// Brazilian Portuguese is the Portuguese the app writes, so a screen reader reads it as Brazil's.
const TAGS: Readonly<Record<Locale, string>> = { es: 'es', en: 'en', pt: 'pt-BR' };

/** The language tag a locale's texts are in, as a page or an element names it in `lang`. */
export function localeTag(locale: Locale): string {
	return TAGS[locale];
}

/** Where a player's locale can come from, best first. */
export interface LocaleSources {
	/** The player's own pick, saved on the device. */
	readonly saved: string | undefined;
	/** What the platform reports for the player. */
	readonly platform: string | undefined;
	/** The browser's languages, in its order of preference. */
	readonly browser: readonly string[];
}

/**
 * The first locale among the sources that the build offers, or English: one it doesn't offer is
 * skipped as one the app doesn't carry is.
 */
export function pickLocale(
	{ saved, platform, browser }: LocaleSources,
	offered: readonly Locale[],
): Locale {
	for (const tag of [saved, platform, ...browser]) {
		const locale = tag === undefined ? undefined : matchLocale(tag, offered);
		if (locale) return locale;
	}
	return DEFAULT_LOCALE;
}

/**
 * The locale of `among` for a language tag, matched by its language alone: es-CL and es-419 are
 * Spanish, and pt-PT is the app's Portuguese too. Platforms write tags as en-US or en_US, in any
 * case.
 */
export function matchLocale(tag: string, among: readonly Locale[]): Locale | undefined {
	const language = tag.trim().toLowerCase().split(/[-_]/)[0];
	return among.find((locale) => locale === language);
}
