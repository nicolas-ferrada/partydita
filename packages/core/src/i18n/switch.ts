// A switch of language: the language on screen stays until the texts of the one picked come, and
// says so if they couldn't, and why, until the player picks again.
import type { ChunkFailure } from '../chunk';
import type { Locale } from './locale';

/** The language on screen, and a switch from it. */
export interface LocaleState {
	/** The language on screen, whose texts are there. */
	readonly current: Locale;
	/** The language picked, while its texts are on their way. */
	readonly coming?: Locale | undefined;
	/** The language picked whose texts couldn't come, until the next pick. */
	readonly failed?: Locale | undefined;
	/**
	 * Whether those texts couldn't come because a newer build took them away, which only the
	 * platform's relaunch gets, rather than for the connection.
	 */
	readonly outdated?: boolean | undefined;
}

/**
 * A pick: the language on screen stays as it is, dropping a switch on its way; one whose texts are
 * there already switches at once; any other waits for its texts.
 */
export function pickLanguage(state: LocaleState, locale: Locale, loaded: boolean): LocaleState {
	if (locale === state.current || loaded) return { current: locale };
	return { current: state.current, coming: locale };
}

/** The texts of `locale` came: the switch to it happens, unless a later pick dropped it. */
export function languageCame(state: LocaleState, locale: Locale): LocaleState {
	return state.coming === locale ? { current: locale } : state;
}

/** The texts of `locale` couldn't come, for `why`: the language on screen stays, and says so. */
export function languageFailed(state: LocaleState, locale: Locale, why: ChunkFailure): LocaleState {
	if (state.coming !== locale) return state;
	return why === 'outdated'
		? { current: state.current, failed: locale, outdated: true }
		: { current: state.current, failed: locale };
}
