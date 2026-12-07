// The Daily Trivia, played over HTTP rather than in a room: today's status, a play's start and each
// answer, with what they answer and their codes; how many questions a day has; the day's public
// page, which a shared result links to; and, inside a Discord Activity, the link that brings it to
// the server's channel the Activity runs in. The server decides everything: the day, the questions
// and their order for each player, when the options open, every point and the streak.
import type { ContentLocale } from './locales';
import {
	arrayOf,
	httpsUrl,
	nullable,
	number,
	object,
	oneOf,
	parser,
	string,
	type Parse,
	type Reader,
} from './parse';
import { readProgress, type Progress } from './progress';
import type { ApiRequest } from './request';

/** How many questions a day has, the same for everyone. */
export const DAILY_QUESTIONS = 5;

/** The languages the Daily Trivia and its public page come in. */
export const DAILY_LOCALES = ['es', 'en', 'pt'] as const;

export type DailyLocale = (typeof DAILY_LOCALES)[number];

/**
 * The Daily Trivia's language for a player's, among the languages the build offers (`offered`):
 * the player's own where the build offers it, and Spanish where it doesn't, as the server plays a
 * language it doesn't offer. So Portuguese asks for Portuguese only in a build that offers it.
 */
export function dailyLocale(locale: ContentLocale, offered: readonly ContentLocale[]): DailyLocale {
	return offered.includes(locale) ? locale : 'es';
}

/** A player's numbers over every day they played. */
export interface DailyStats {
	readonly played: number;
	/** Plays with every question right. */
	readonly perfect: number;
	/** How many plays had 0, 1, … every question right, by that number. */
	readonly dist: readonly number[];
	readonly bestStreak: number;
	readonly bestScore: number;
}

/** One of a finished day's questions, with its answer. */
export interface DailyAnswered {
	/** Its category's id. */
	readonly cat: string;
	/** Its category's name, in the language asked for. */
	readonly catName: string;
	readonly text: string;
	readonly answer: string;
}

/** Today's play, once started. */
export interface DailyPlayed {
	/** The right answers, one bit per question, the first question's the lowest. */
	readonly mask: number;
	/** How many were right. */
	readonly hits: number;
	readonly score: number;
	/** The streak this play makes. */
	readonly streak: number;
	/** How many questions are closed so far: every one once finished. */
	readonly step: number;
	/** The questions with their answers, only once finished: none before. */
	readonly questions: readonly DailyAnswered[];
}

/** Today's Daily Trivia, as the player stands in it. */
export interface DailyStatus {
	/** Today's number, from #1. */
	readonly day: number;
	/** When today ends, in milliseconds since the epoch. */
	readonly endsAt: number;
	/** Today's play, or null before it starts. */
	readonly played: DailyPlayed | null;
	/** Today's streak where today is played, else yesterday's, else 0. */
	readonly streak: number;
	readonly stats: DailyStats;
	/**
	 * Present, and true, only where the status was asked with a Discord server's channel that is
	 * that server's Daily Trivia channel.
	 */
	readonly here?: true;
}

/**
 * A Discord server's channel that an Activity runs in, by the ids Discord's SDK names it with: the
 * server's (`guildId`) and the channel's (`channelId`).
 */
export interface ActivityChannel {
	readonly guildId: string;
	readonly channelId: string;
}

/** A question to answer, in this player's own order of its options. */
export interface DailyQuestion {
	readonly day: number;
	/** From 0. */
	readonly index: number;
	/** How many questions the day has. */
	readonly total: number;
	readonly question: {
		readonly cat: string;
		/** Its category's name, in the play's language. */
		readonly catName: string;
		readonly text: string;
		/** In this player's own order: the place on screen is what an answer sends. */
		readonly options: readonly string[];
	};
	/** Milliseconds from its arrival until its options open, while it's read. */
	readonly opensIn: number;
	/** Milliseconds to answer once they open. */
	readonly answerMs: number;
	/** Opaque: sent back with the answer. Never logged or reported. */
	readonly state: string;
}

/** One of the day's questions, for the result's review. */
export interface DailyReviewed {
	readonly cat: string;
	readonly catName: string;
	readonly text: string;
	/** In this player's order. */
	readonly options: readonly string[];
	/** The place they picked, from 0; -1 when the time ran out; -2 when unknown, before a resume. */
	readonly pick: number;
	/** The right option's place. */
	readonly correct: number;
	readonly right: boolean;
	/** Null when unknown, before a resume. */
	readonly points: number | null;
}

/** The finished play: after the last answer, or a start that resumes a play whose last was open. */
export interface DailyResult {
	readonly done: true;
	readonly day: number;
	readonly endsAt: number;
	readonly mask: number;
	readonly hits: number;
	readonly score: number;
	readonly streak: number;
	readonly results: readonly DailyReviewed[];
	/** What the play gave, as after a game (`game` is `daily`). */
	readonly progress: Progress;
	readonly stats: DailyStats;
}

/** What a start or an answer answers: the next question, or the result after the last. */
export type DailyStep = DailyQuestion | DailyResult;

const options = arrayOf(string);

const stats: Reader<DailyStats> = object((each) => ({
	played: each.required('played', number),
	perfect: each.required('perfect', number),
	dist: each.required('dist', arrayOf(number)),
	bestStreak: each.required('bestStreak', number),
	bestScore: each.required('bestScore', number),
}));

const played: Reader<DailyPlayed> = object((each) => ({
	mask: each.required('mask', number),
	hits: each.required('hits', number),
	score: each.required('score', number),
	streak: each.required('streak', number),
	step: each.required('step', number),
	questions: each.required(
		'questions',
		arrayOf(
			object((question) => ({
				cat: question.required('cat', string),
				catName: question.required('catName', string),
				text: question.required('text', string),
				answer: question.required('answer', string),
			})),
		),
	),
}));

export const parseDailyStatus: Parse<DailyStatus> = parser(
	object((status) => ({
		day: status.required('day', number),
		endsAt: status.required('endsAt', number),
		played: status.required('played', nullable(played)),
		streak: status.required('streak', number),
		stats: status.required('stats', stats),
		...status.optional('here', oneOf([true])),
	})),
);

const question: Reader<DailyQuestion> = object((step) => ({
	day: step.required('day', number),
	index: step.required('index', number),
	total: step.required('total', number),
	question: step.required(
		'question',
		object((asked) => ({
			cat: asked.required('cat', string),
			catName: asked.required('catName', string),
			text: asked.required('text', string),
			options: asked.required('options', options),
		})),
	),
	opensIn: step.required('opensIn', number),
	answerMs: step.required('answerMs', number),
	state: step.required('state', string),
}));

const result: Reader<DailyResult> = object((step) => ({
	done: step.required('done', oneOf([true])),
	day: step.required('day', number),
	endsAt: step.required('endsAt', number),
	mask: step.required('mask', number),
	hits: step.required('hits', number),
	score: step.required('score', number),
	streak: step.required('streak', number),
	results: step.required(
		'results',
		arrayOf(
			object((each) => ({
				cat: each.required('cat', string),
				catName: each.required('catName', string),
				text: each.required('text', string),
				options: each.required('options', options),
				pick: each.required('pick', number),
				correct: each.required('correct', number),
				right: each.required('right', oneOf([true, false])),
				points: each.required('points', nullable(number)),
			})),
		),
	),
	progress: step.required('progress', readProgress),
	stats: step.required('stats', stats),
}));

/** A start's or an answer's answer: a result says it's `done`, and anything else is a question. */
export const parseDailyStep: Parse<DailyStep> = parser((value, at) =>
	typeof value === 'object' &&
	value !== null &&
	(value as { readonly done?: unknown }).done !== undefined
		? result(value, at)
		: question(value, at),
);

/** Whether a step is the finished play's result. */
export function isDailyResult(step: DailyStep): step is DailyResult {
	return 'done' in step;
}

/** `no_daily`: there's no Daily Trivia here, or today. Hide it. */
export const DAILY_STATUS_ERROR_CODES = ['no_daily'] as const;

export type DailyStatusErrorCode = (typeof DAILY_STATUS_ERROR_CODES)[number];

/**
 * - `session_revoked`: the account no longer exists.
 * - `no_daily`: none here, or today.
 * - `consent_required`: the session lacks terms the server takes.
 * - `already_played`: today's play is finished.
 */
export const DAILY_START_ERROR_CODES = [
	'session_revoked',
	'no_daily',
	'consent_required',
	'already_played',
] as const;

export type DailyStartErrorCode = (typeof DAILY_START_ERROR_CODES)[number];

/**
 * - `bad_state`: not a state of the server's, someone else's, or expired.
 * - `bad_choice`: a choice off the options.
 * - `session_revoked`, `no_daily`, `consent_required`: as a start's.
 * - `too_early`: the options weren't open yet, or no choice before the time ran out.
 * - `stale_state`: the play moved past this state, from another device or sent twice: a start
 *   resumes it.
 */
export const DAILY_ANSWER_ERROR_CODES = [
	'bad_state',
	'bad_choice',
	'session_revoked',
	'no_daily',
	'consent_required',
	'too_early',
	'stale_state',
] as const;

export type DailyAnswerErrorCode = (typeof DAILY_ANSWER_ERROR_CODES)[number];

/**
 * Today's status, its category names in `lang`, the player's Daily Trivia language
 * (`dailyLocale`), as every request here asks for it. Inside a Discord Activity that runs in a
 * server's channel, `channel` names it, for the server to say whether it's that server's Daily
 * Trivia channel (`here`). It never changes the rest of the answer, and elsewhere, a DM or a group
 * DM included, it's left out.
 */
export function getDailyStatus(
	lang: DailyLocale,
	channel?: ActivityChannel,
): ApiRequest<DailyStatus, DailyStatusErrorCode> {
	const query = new URLSearchParams({ lang });
	if (channel !== undefined) {
		query.set('guild', channel.guildId);
		query.set('channel', channel.channelId);
	}
	return {
		method: 'GET',
		path: `/api/daily?${query.toString()}`,
		session: 'required',
		parse: parseDailyStatus,
		errors: DAILY_STATUS_ERROR_CODES,
	};
}

/**
 * Starts today's play in `lang`, or resumes it: the first question, or the next one. Inside a
 * Discord Activity, `instanceId` is the SDK's id of its instance, sent on every start there, for the
 * server to count the play in the server whose channel it runs in, never who played. It never
 * changes the answer, and elsewhere it's left out.
 */
export function startDaily(
	lang: DailyLocale,
	instanceId?: string,
): ApiRequest<DailyStep, DailyStartErrorCode> {
	return {
		method: 'POST',
		path: '/api/daily/start',
		session: 'required',
		body: instanceId === undefined ? { lang } : { lang, discordInstanceId: instanceId },
		parse: parseDailyStep,
		errors: DAILY_START_ERROR_CODES,
	};
}

/**
 * Answers `asked` with the option at `place` on screen, its options' order the server's for this
 * player, or with none (null) once the time ran out. Null for a place off its options, which the
 * server would refuse.
 */
export function answerDaily(
	asked: Pick<DailyQuestion, 'question' | 'state'>,
	place: number | null,
): ApiRequest<DailyStep, DailyAnswerErrorCode> | null {
	if (
		place !== null &&
		!(Number.isInteger(place) && place >= 0 && place < asked.question.options.length)
	) {
		return null;
	}
	return {
		method: 'POST',
		path: '/api/daily/answer',
		session: 'required',
		body: { state: asked.state, choice: place },
		parse: parseDailyStep,
		errors: DAILY_ANSWER_ERROR_CODES,
	};
}

/**
 * The link that adds the app to the server whose channel a Discord Activity runs in, for the Daily
 * Trivia to arrive in that channel every day: Discord's authorization page, for that server alone,
 * which only someone who manages it can complete. It works for a short while only, so it's asked
 * for as it's opened. The app learns nothing back.
 */
export interface DailyInstall {
	readonly url: string;
}

export const parseDailyInstall: Parse<DailyInstall> = parser(
	object((install) => ({ url: install.required('url', httpsUrl) })),
);

/**
 * - `bad_instance`: the instance id has the wrong shape.
 * - `not_in_instance`: Discord says the player isn't in that instance, or the session didn't come
 *   from a Discord sign-in.
 * - `no_daily`: no Daily Trivia here.
 * - `not_in_server`: the Activity runs in a DM or a group, not in a server's channel: don't offer
 *   it there.
 * - `too_many_rooms`: asked too often lately, as for an instance's room.
 * - `instance_check_failed`: Discord couldn't be asked. Retry.
 * - `instance_check_unavailable`: this environment can't check instances.
 */
export const DAILY_INSTALL_ERROR_CODES = [
	'bad_instance',
	'not_in_instance',
	'no_daily',
	'not_in_server',
	'too_many_rooms',
	'instance_check_failed',
	'instance_check_unavailable',
] as const;

export type DailyInstallErrorCode = (typeof DAILY_INSTALL_ERROR_CODES)[number];

/**
 * The link that brings the Daily Trivia to the channel of the Discord Activity whose instance is
 * `instanceId`, its daily message there in `lang`.
 */
export function installDaily(
	instanceId: string,
	lang: DailyLocale,
): ApiRequest<DailyInstall, DailyInstallErrorCode> {
	return {
		method: 'POST',
		path: '/api/daily/install',
		session: 'required',
		body: { discordInstanceId: instanceId, lang },
		parse: parseDailyInstall,
		errors: DAILY_INSTALL_ERROR_CODES,
	};
}

/** The day's public page's path in each language, which a shared result links to. */
export const DAILY_PAGE_PATHS = {
	es: '/hoy',
	en: '/today',
	pt: '/hoje',
} as const satisfies Record<DailyLocale, string>;

/**
 * Day `day`'s public page's path in `lang`, the player's Daily Trivia language (`dailyLocale`):
 * `/today/14`, `/hoy/14`, `/hoje/14`.
 */
export function dailyPagePath(lang: DailyLocale, day: number): string {
	return `${DAILY_PAGE_PATHS[lang]}/${day}`;
}
