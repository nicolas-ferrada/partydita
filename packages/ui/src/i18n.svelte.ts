// The app's translations as Svelte state: switching the locale redraws every text at once.
import {
	pickLocale,
	saveLocale,
	savedLocale,
	translator,
	type Locale,
	type MessageKey,
	type Platform,
	type TranslateArgs,
} from '@partydita/core';

export interface I18n {
	readonly locale: Locale;
	t<Key extends MessageKey>(key: Key, ...args: TranslateArgs<Key>): string;
	/** Switches every text to a locale and remembers it on the device. */
	setLocale(locale: Locale): void;
}

/**
 * The translations, starting in the player's saved pick, then the platform's locale, then the
 * browser's languages, then English.
 */
export function createI18n(platform: Platform, browserLanguages: readonly string[]): I18n {
	let locale = $state(
		pickLocale({
			saved: savedLocale(platform.storage),
			platform: platform.locale,
			browser: browserLanguages,
		}),
	);
	const translate = $derived(translator(locale));
	return {
		get locale() {
			return locale;
		},
		t(key, ...args) {
			return translate(key, ...args);
		},
		setLocale(next) {
			locale = next;
			saveLocale(platform.storage, next);
		},
	};
}
