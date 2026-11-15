// What a computer's Daily Trivia screen shows in its column beside a question, which a phone's
// leaves out: a mark for each of the day's questions, closed, on screen or still to play, never
// right or wrong, which the Daily Trivia says only at the end; and the streak the player stands on,
// the one its start showed, as today's status said it. The server's numbers, as they came.
import type { DailyCard } from './dailyStatus';

/** How one of the day's questions stands while one is on screen. */
export type DailyMark = 'closed' | 'now' | 'toPlay';

/** A mark for each of the day's `total` questions, while the one at `index`, from 0, is on screen. */
export function marksOf(index: number, total: number): DailyMark[] {
	return Array.from({ length: total }, (_, at) =>
		at < index ? 'closed' : at === index ? 'now' : 'toPlay',
	);
}

/**
 * The streak the player stands on while today's play goes on: the one a play left halfway makes,
 * or before today's play, the one it would keep, as the start shows them; 0 without today's status.
 */
export function playingStreak(card: DailyCard): number {
	if (card.kind !== 'today') return 0;
	const { played, streak } = card.status;
	return played === null ? streak : played.streak;
}
