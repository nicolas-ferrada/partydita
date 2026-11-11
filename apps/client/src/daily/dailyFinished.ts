// A finished Daily Trivia, as its result shows it: from the play's own result right after it, with
// what the play gave and each pick, or from today's status as the screen opens on it again, which
// keeps each question's answer but no pick. Every number is the server's, as it came.
import type { DailyResult, DailyStats, Progress } from '@partydita/protocol';
import { rightAt, type PlayedStatus } from './dailyStatus';

/** One of the day's questions, as the result's review shows it. */
export interface DailyReviewed {
	readonly catName: string;
	readonly text: string;
	/** The right option's words. */
	readonly answer: string;
	readonly right: boolean;
	/** The option the player picked, where it was wrong and is known: null otherwise. */
	readonly yours: string | null;
	/** The time ran out with no pick. */
	readonly unanswered: boolean;
}

export interface DailyFinished {
	readonly day: number;
	/** When today ends, in milliseconds since the epoch: the next day's comes then. */
	readonly endsAt: number;
	/** The right answers, one bit per question, the first question's the lowest. */
	readonly mask: number;
	readonly hits: number;
	readonly score: number;
	/** The streak this play makes. */
	readonly streak: number;
	/** The player's numbers over every day they played, today's included. */
	readonly stats: DailyStats;
	readonly review: readonly DailyReviewed[];
	/** What the play gave, right after it: none as the screen opens on it again. */
	readonly progress: Progress | null;
}

// The pick the API's contract sends where the time ran out.
const TIMED_OUT = -1;

/** The play just finished, as its result says it. */
export function finishedOfResult(result: DailyResult): DailyFinished {
	return {
		day: result.day,
		endsAt: result.endsAt,
		mask: result.mask,
		hits: result.hits,
		score: result.score,
		streak: result.streak,
		stats: result.stats,
		review: result.results.map(({ catName, text, options, pick, correct, right }) => ({
			catName,
			text,
			answer: options[correct] ?? '',
			right,
			// A place off the options, as a pick before a resume, isn't known.
			yours: right ? null : (options[pick] ?? null),
			unanswered: pick === TIMED_OUT,
		})),
		progress: result.progress,
	};
}

/** Today's play, finished before the screen opened, as today's status says it. */
export function finishedOfStatus({ day, endsAt, played, stats }: PlayedStatus): DailyFinished {
	return {
		day,
		endsAt,
		mask: played.mask,
		hits: played.hits,
		score: played.score,
		streak: played.streak,
		stats,
		review: played.questions.map(({ catName, text, answer }, index) => ({
			catName,
			text,
			answer,
			right: rightAt(played.mask, index),
			yours: null,
			unanswered: false,
		})),
		progress: null,
	};
}
