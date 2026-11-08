// A game's own texts, as the app gives them to it: its translation function in the language on
// screen, which switches with the app's, and the check that every language has each of its keys.
// And game-kit's texts, from the app's own dictionaries, for the game to hand to game-kit's pieces.
import {
	fillText,
	LOCALES,
	translator,
	type Locale,
	type TextParams,
	type Translate,
} from '@partydita/core';
import type { GameLocales, GameTexts, GameTranslate, KitTranslate } from '@partydita/game-kit';

/**
 * The translation function of a game's `texts`, in the language `locale` says now. Read on every
 * call, so that a component's text follows a switch of language at once.
 */
export function gameTranslator(
	texts: GameLocales<GameTexts>,
	locale: () => Locale,
): GameTranslate<GameTexts> {
	const numbers = new Map<Locale, Intl.NumberFormat>();
	const numbersOf = (now: Locale): Intl.NumberFormat => {
		let found = numbers.get(now);
		if (!found) numbers.set(now, (found = new Intl.NumberFormat(now)));
		return found;
	};
	return (key, ...args) => {
		const now = locale();
		const params: TextParams | undefined = args[0];
		// A key the game's English lacks is a mistake its own test catches: shown as written.
		return fillText(texts[now][key] ?? key, params, numbersOf(now));
	};
}

/**
 * The translation function of game-kit's own pieces, over the app's dictionaries, in the language
 * `locale` says now. Read on every call, as a game's.
 */
export function kitTranslator(locale: () => Locale): KitTranslate {
	const translators = new Map<Locale, Translate>();
	return (key, ...args) => {
		const now = locale();
		let translate = translators.get(now);
		if (!translate) translators.set(now, (translate = translator(now)));
		return translate(key, ...args);
	};
}

const params = (text: string): string[] =>
	[...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name ?? '').sort();

/**
 * What's wrong with a game's texts, a line each: a language missing a key English has, or having
 * one it lacks, a text with other parameters than English's, or an empty one. None when they hold.
 */
export function textProblems(texts: GameLocales<GameTexts>): string[] {
	const english = texts.en;
	return LOCALES.flatMap((locale) => {
		const own: Readonly<Record<string, string>> = texts[locale];
		const missing = Object.keys(english)
			.filter((key) => !Object.prototype.hasOwnProperty.call(own, key))
			.map((key) => `${locale} lacks ${key}`);
		const extra = Object.keys(own)
			.filter((key) => !Object.prototype.hasOwnProperty.call(english, key))
			.map((key) => `${locale} has ${key}, which English lacks`);
		const off = Object.entries(own).flatMap(([key, text]) => {
			const theirs = english[key];
			if (text.trim() === '') return [`${locale} has an empty ${key}`];
			if (theirs === undefined) return [];
			return params(text).join() === params(theirs).join()
				? []
				: [`${locale} ${key} has other parameters than English`];
		});
		return [...missing, ...extra, ...off];
	});
}
