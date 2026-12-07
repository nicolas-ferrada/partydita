// The app's translations as Svelte state: switching the locale redraws every text at once, once its
// texts have come. Only the texts of the language on screen are fetched, and another's as the
// player picks it, saying why where they don't come; the first screen's number format is made while
// its texts come.
import {
	fetchChunk,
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
	type VersionCheck,
} from '@partydita/core';

export interface I18n {
	readonly locale: Locale;
	/** The locales the player may pick, as the build offers them, in the app's order. */
	readonly offered: readonly Locale[];
	t<Key extends MessageKey>(key: Key, ...args: TranslateArgs<Key>): string;
	/**
	 * Switches every text to a locale once its texts are there, and remembers it on the device.
	 * Until they come, the locale on screen stays; if they can't, it says which failed, and why.
	 */
	setLocale(locale: Locale): void;
	/** The locale picked while its texts are on their way. */
	readonly coming?: Locale | undefined;
	/** The locale picked whose texts couldn't come, until the next pick. */
	readonly failed?: Locale | undefined;
	/**
	 * Whether those texts couldn't come because a newer build took them away, which only the
	 * platform's relaunch gets, rather than for the connection.
	 */
	readonly outdated?: boolean | undefined;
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
	/** The locales the build offers (`offeredLocales`): the only ones the player gets or picks. */
	readonly offered: readonly Locale[];
	/** Fetches a locale's texts. */
	readonly load: (locale: Locale) => Promise<Messages>;
	/** Asked where a switch's texts didn't come, whether a newer build took them away. */
	readonly version: VersionCheck;
	readonly timers: Pick<Timers, 'setTimeout'>;
}

/**
 * The translations, in the player's saved pick, then the platform's locale, then the browser's
 * languages, then English, the first of them the build offers, whose texts it fetches at once.
 * Until they come, a text is empty: the first screen waits for `ready`.
 */
export function createI18n({
	platform,
	languages,
	offered,
	load,
	version,
	timers,
}: I18nOptions): StartedI18n {
	const first = pickLocale(
		{
			saved: savedLocale(platform.storage, offered),
			platform: platform.locale,
			browser: languages,
		},
		offered,
	);
	let state = $state.raw<LocaleState>({ current: first });
	// Every locale's texts that came, replaced whole as one more does.
	let loaded = $state.raw<Partial<Record<Locale, Messages>>>({});
	// Each locale's number format, made once. The page's first one loads the number data of its
	// locale, which holds a slow phone's processor for tens of milliseconds: so the first screen's is
	// made in a task of its own while its texts are on their way, rather than as it mounts. Not
	// state: a cache nothing redraws by, which `translate` below fills, where state can't change.
	const numbers: Partial<Record<Locale, Intl.NumberFormat>> = {};
	const numbersOf = (locale: Locale): Intl.NumberFormat =>
		(numbers[locale] ??= new Intl.NumberFormat(locale));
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
		offered,
		get coming() {
			return state.coming;
		},
		get failed() {
			return state.failed;
		},
		get outdated() {
			return state.outdated;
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
			void fetchChunk(() => load(next), version).then((fetched) => {
				if (fetched.kind !== 'came') {
					state = languageFailed(state, next, fetched.kind);
					return;
				}
				loaded = { ...loaded, [next]: fetched.module };
				const before = state;
				state = languageCame(state, next);
				if (state !== before) saveLocale(platform.storage, next);
			});
		},
	};
}
