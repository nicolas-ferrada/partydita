// The app's translations as Svelte state: switching the locale redraws every text at once, once its
// texts have come. Only the texts of the language on screen are fetched, and another's as the
// player picks it; the first screen's number format is made while its texts come.
import {
	languageCame,
	languageFailed,
	pickLanguage,
	pickLocale,
	reloadIn,
	saveLocale,
	savedLocale,
	translatorOf,
	type Locale,
	type LocaleState,
	type MessageKey,
	type Messages,
	type Platform,
	type Timers,
	type TranslateArgs,
} from '@partydita/core';

export interface I18n {
	readonly locale: Locale;
	t<Key extends MessageKey>(key: Key, ...args: TranslateArgs<Key>): string;
	/**
	 * Switches every text to a locale once its texts are there, and remembers it on the device.
	 * Until they come, the locale on screen stays; if they can't, it says which failed.
	 */
	setLocale(locale: Locale): void;
	/** The locale picked while its texts are on their way. */
	readonly coming?: Locale | undefined;
	/** The locale picked whose texts couldn't come, until the next pick. */
	readonly failed?: Locale | undefined;
}

/** The translations as the page starts them, with the wait for the first screen's texts. */
export interface StartedI18n extends I18n {
	/** Settles once the texts of the locale on screen are there, asking again until they are. */
	readonly ready: Promise<void>;
}

export interface I18nOptions {
	readonly platform: Pick<Platform, 'storage' | 'locale'>;
	/** The browser's languages, in its order of preference. */
	readonly languages: readonly string[];
	/** Fetches a locale's texts. */
	readonly load: (locale: Locale) => Promise<Messages>;
	readonly timers: Pick<Timers, 'setTimeout'>;
}

/**
 * The translations, in the player's saved pick, then the platform's locale, then the browser's
 * languages, then English, whose texts it fetches at once. Until they come, a text is empty: the
 * first screen waits for `ready`.
 */
export function createI18n({ platform, languages, load, timers }: I18nOptions): StartedI18n {
	const first = pickLocale({
		saved: savedLocale(platform.storage),
		platform: platform.locale,
		browser: languages,
	});
	let state = $state.raw<LocaleState>({ current: first });
	// Every locale's texts that came, replaced whole as one more does.
	let loaded = $state.raw<Partial<Record<Locale, Messages>>>({});
	// Each locale's number format, made once. The page's first one loads the number data of its
	// locale, which holds a slow phone's processor for tens of milliseconds: so the first screen's is
	// made in a task of its own while its texts are on their way, rather than as it mounts. A plain
	// map: a cache nothing redraws by, which `translate` below fills, where state can't change.
	const numbers = new Map<Locale, Intl.NumberFormat>();
	const numbersOf = (locale: Locale): Intl.NumberFormat => {
		let found = numbers.get(locale);
		if (!found) numbers.set(locale, (found = new Intl.NumberFormat(locale)));
		return found;
	};
	const translate = $derived.by(() => {
		const messages = loaded[state.current];
		return messages && translatorOf(state.current, messages, numbersOf(state.current));
	});

	const ready = new Promise<void>((resolve) => {
		const fetchFirst = (failures: number): void => {
			load(first).then(
				(messages) => {
					loaded = { ...loaded, [first]: messages };
					resolve();
				},
				() => void timers.setTimeout(() => fetchFirst(failures + 1), reloadIn(failures + 1)),
			);
		};
		fetchFirst(0);
	});
	timers.setTimeout(() => void numbersOf(first), 0);

	return {
		get locale() {
			return state.current;
		},
		get coming() {
			return state.coming;
		},
		get failed() {
			return state.failed;
		},
		ready,
		t(key, ...args) {
			return translate?.(key, ...args) ?? '';
		},
		setLocale(next) {
			if (next === state.coming) return;
			state = pickLanguage(state, next, loaded[next] !== undefined);
			if (state.coming === undefined) {
				saveLocale(platform.storage, next);
				return;
			}
			load(next).then(
				(messages) => {
					loaded = { ...loaded, [next]: messages };
					const before = state;
					state = languageCame(state, next);
					if (state !== before) saveLocale(platform.storage, next);
				},
				() => {
					state = languageFailed(state, next);
				},
			);
		},
	};
}
