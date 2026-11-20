// The Daily Trivia's screen on its way, from the press that opens it to its start: one wait, whose
// one shape, its start's, stands for its code and today's status alike, laid out as the start will
// be as far as today's status is known, so that what comes fades in once, where its shape stood.
import type { DailyCard } from './dailyStatus';

/**
 * Whether the screen waits: while its code comes, and then, while its frame's shape still stands for
 * what it shows, until it says that what it shows is there (`coming`: today's status), which it
 * hasn't yet as it mounts. Once it showed, a wait of its own, as after "Try again", has its own shape.
 */
export function dailyWaits(code: boolean, covered: boolean, coming: boolean | undefined): boolean {
	return !code || (covered && coming !== false);
}

/**
 * Whether the start's shape holds the streak's place: where today's status is known, before today's
 * play, with a streak, which the start then shows under the day's questions.
 */
export function shapeStreak(card: DailyCard): boolean {
	return card.kind === 'today' && card.status.played === null && card.status.streak > 0;
}
