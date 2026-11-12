// The nicknames the entry suggests, already written in its field, and another at each press of its
// dice: the client's own list, each one a translation key, so that it reads in the language on
// screen.
import { clamp, type MessageKey } from '@partydita/core';

export const NICKNAME_SUGGESTIONS = [
	'nickname.taco',
	'nickname.avocado',
	'nickname.churro',
	'nickname.llama',
	'nickname.mango',
	'nickname.cactus',
	'nickname.empanada',
	'nickname.pickle',
	'nickname.burrito',
	'nickname.penguin',
	'nickname.pinata',
	'nickname.volcano',
	'nickname.nacho',
	'nickname.armadillo',
	'nickname.quesadilla',
	'nickname.jalapeno',
	'nickname.coconut',
	'nickname.tamale',
	'nickname.papaya',
	'nickname.alpaca',
] as const satisfies readonly MessageKey[];

export type NicknameSuggestion = (typeof NICKNAME_SUGGESTIONS)[number];

/** One of the suggestions, picked by `random`, a number from 0 up to 1 as Math.random gives. */
export function suggestNickname(random: () => number = Math.random): NicknameSuggestion {
	const last = NICKNAME_SUGGESTIONS.length - 1;
	return NICKNAME_SUGGESTIONS[clamp(Math.floor(random() * (last + 1)), 0, last)] ?? 'nickname.taco';
}

/**
 * One of the suggestions other than `current`, picked by `random` among the rest, so that the dice
 * always writes a new one.
 */
export function anotherNickname(
	current: NicknameSuggestion,
	random: () => number = Math.random,
): NicknameSuggestion {
	const rest = NICKNAME_SUGGESTIONS.filter((key) => key !== current);
	const last = rest.length - 1;
	return rest[clamp(Math.floor(random() * (last + 1)), 0, last)] ?? current;
}
