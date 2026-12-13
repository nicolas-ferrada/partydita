// The app's translations as Svelte state: switching the locale redraws every text at once, once its
// texts have come. Only the texts of the language on screen are fetched, and another's as the
// player picks it, saying why where they don't come; the first screen's number format is made while
// its texts come. The first screen waits for its own texts alone: the rest come with the first
// chunk of the app's code that shows them, which waits for them as well as for its code.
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
	type FirstMessages,
	type LaterMessages,
	type Locale,
	type LocaleState,
	type MessageKey,
	type Platform,
	type Timers,
	type TranslateArgs,
	type VersionCheck,
} from '@partydita/core';
import { untrack } from 'svelte';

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

/**
 * Makes `load`, the fetch of a chunk of the app's code, settle only once the texts that come after
 * the first screen are there too, in the language on screen: fetched beside the chunk where they
 * aren't yet, by every chunk that asks meanwhile at once. Rejected where either can't come, so that
 * the chunk's place says why, as for its code. Every chunk the first screen's code fetches, and
 * that shows a text of those, is fetched through it; a chunk it fetches in turn finds them there.
 */
export type WithLaterTexts = <Module>(load: () => Promise<Module>) => () => Promise<Module>;

/** The translations as the page starts them, with the wait for the first screen's texts. */
export interface StartedI18n extends I18n {
	/** Settles once the texts the first screen shows, in the locale on screen, are there. */
	readonly ready: Promise<void>;
	readonly withLaterTexts: WithLaterTexts;
}

export interface I18nOptions {
	readonly platform: Pick<Platform, 'storage' | 'locale'>;
	/** The browser's languages, in its order of preference. */
	readonly languages: readonly string[];
	/** The locales the build offers (`offeredLocales`): the only ones the player gets or picks. */
	readonly offered: readonly Locale[];
	/** Fetches a locale's texts that the first screen waits for. */
	readonly load: (locale: Locale) => Promise<FirstMessages>;
	/** Fetches a locale's texts that come after the first screen. */
	readonly loadLater: (locale: Locale) => Promise<LaterMessages>;
	/** Asked where a switch's texts didn't come, whether a newer build took them away. */
	readonly version: VersionCheck;
	readonly timers: Pick<Timers, 'setTimeout'>;
}

/**
 * The translations, in the player's saved pick, then the platform's locale, then the browser's
 * languages, then English, the first of them the build offers, whose texts that the first screen
 * waits for it fetches at once. Until they come, a text is empty: the first screen waits for
 * `ready`. A switch waits for all of the new locale's texts, since what's on screen may show any.
 */
export function createI18n({
	platform,
	languages,
	offered,
	load,
	loadLater,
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
	// Every locale's texts that came, those the first screen waits for and those that come after it,
	// each replaced whole as one more does.
	let firstTexts = $state.raw<Partial<Record<Locale, FirstMessages>>>({});
	let laterTexts = $state.raw<Partial<Record<Locale, LaterMessages>>>({});
	// Each locale's later texts while they're on their way, which every chunk that waits for them
	// shares, until they come or fail.
	const comingLater: Partial<Record<Locale, Promise<void>>> = {};
	// Each locale's number format, made once. The page's first one loads the number data of its
	// locale, which holds a slow phone's processor for tens of milliseconds: so the first screen's is
	// made in a task of its own while its texts are on their way, rather than as it mounts. Not
	// state: a cache nothing redraws by, which `translate` below fills, where state can't change.
	const numbers: Partial<Record<Locale, Intl.NumberFormat>> = {};
	const numbersOf = (locale: Locale): Intl.NumberFormat =>
		(numbers[locale] ??= new Intl.NumberFormat(locale));
	const translate = $derived.by(() => {
		const messages = firstTexts[state.current];
		if (!messages) return undefined;
		const later = laterTexts[state.current];
		return translatorOf(
			state.current,
			later ? { ...messages, ...later } : messages,
			numbersOf(state.current),
		);
	});

	const firstOf = (locale: Locale): Promise<void> =>
		firstTexts[locale]
			? Promise.resolve()
			: load(locale).then((messages) => {
					firstTexts = { ...firstTexts, [locale]: messages };
				});
	const laterOf = (locale: Locale): Promise<void> => {
		if (laterTexts[locale]) return Promise.resolve();
		return (comingLater[locale] ??= loadLater(locale)
			.then((messages) => {
				laterTexts = { ...laterTexts, [locale]: messages };
			})
			.finally(() => {
				delete comingLater[locale];
			}));
	};

	const ready = new Promise<void>((resolve) => {
		const fetchFirst = (failures: number): void => {
			firstOf(first).then(resolve, () => {
				timers.setTimeout(() => fetchFirst(failures + 1), reloadIn(failures + 1));
			});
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
			if (!translate) return '';
			// A text that comes after the first screen, asked before they came: by a place fetched
			// without `withLaterTexts`, which none should be. They're fetched now, so that it shows
			// as they come rather than stay empty; where they can't come, the next ask tries again.
			const locale = state.current;
			if (!laterTexts[locale] && !Object.prototype.hasOwnProperty.call(firstTexts[locale], key)) {
				laterOf(locale).catch(() => {});
			}
			return translate(key, ...args);
		},
		setLocale(next) {
			if (next === state.coming) return;
			const there = firstTexts[next] !== undefined && laterTexts[next] !== undefined;
			state = pickLanguage(state, next, there);
			if (state.coming === undefined) {
				saveLocale(platform.storage, next);
				return;
			}
			void fetchChunk(() => Promise.all([firstOf(next), laterOf(next)]), version).then(
				(fetched) => {
					if (fetched.kind !== 'came') {
						state = languageFailed(state, next, fetched.kind);
						return;
					}
					const before = state;
					state = languageCame(state, next);
					if (state !== before) saveLocale(platform.storage, next);
				},
			);
		},
		// Untracked: a place often fetches its chunk from an effect, which shouldn't run again as the
		// language or its texts change.
		withLaterTexts: (load) => () => {
			const later = untrack(() => laterOf(state.current));
			return Promise.all([load(), later]).then(([module]) => module);
		},
	};
}
