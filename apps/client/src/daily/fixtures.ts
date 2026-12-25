// A day of the Daily Trivia as the server would answer it, for the tests: today's status, its five
// questions in a player's order, the result, and a fake server that answers each call as a test
// says and records what was sent; and the grid's squares read back from drawn HTML.
import { ApiError, NetworkError } from '@partydita/core';
import type {
	ApiRequest,
	DailyQuestion,
	DailyResult,
	DailyStats,
	DailyStatus,
	DailyStep,
} from '@partydita/protocol';
import type { NightChannel } from './channelNight';
import type { ChannelOffer } from './dailyChannel';
import { CHECK_ICON, CLOSE_ICON } from './dailyIcons';
import type { PlayedStatus } from './dailyStatus';

export const STATS: DailyStats = {
	played: 9,
	perfect: 2,
	dist: [0, 1, 1, 3, 2, 2],
	bestStreak: 6,
	bestScore: 4620,
};

export const TODAY: DailyStatus = {
	day: 14,
	endsAt: 1_762_840_800_000,
	played: null,
	streak: 3,
	stats: STATS,
};

/** Today's play left halfway: two questions closed, the first of them right. */
export const HALFWAY: PlayedStatus = {
	...TODAY,
	played: { mask: 0b01, hits: 1, score: 900, streak: 4, step: 2, questions: [] },
};

/** Today's question `index`, from 0, read for `opensIn` ms, with its own state. */
export function question(index: number, opensIn = 3000): DailyQuestion {
	return {
		day: 14,
		index,
		total: 5,
		question: {
			cat: 'geo',
			catName: `Category ${index + 1}`,
			text: `Question text ${index + 1}?`,
			options: [`A${index + 1}`, `B${index + 1}`, `C${index + 1}`, `D${index + 1}`],
		},
		opensIn,
		answerMs: 20_000,
		state: `secret-state-${index + 1}`,
	};
}

export const RESULT: DailyResult = {
	done: true,
	day: 14,
	endsAt: 1_762_840_800_000,
	mask: 0b11011,
	hits: 4,
	score: 3870,
	streak: 4,
	results: [0, 1, 2, 3, 4].map((index) => ({
		cat: 'geo',
		catName: `Category ${index + 1}`,
		text: `Question text ${index + 1}?`,
		options: [`A${index + 1}`, `B${index + 1}`, `C${index + 1}`, `D${index + 1}`],
		pick: index === 2 ? -1 : 0,
		correct: index === 2 ? 1 : 0,
		right: index !== 2,
		points: index === 2 ? 0 : 900,
	})),
	progress: {
		game: 'daily',
		xp: 14,
		levelFrom: 4,
		level: 4,
		into: 40,
		needed: 75,
		unlocked: [],
	},
	stats: { ...STATS, played: 10 },
};

/** A call as the fake server saw it. */
export interface Sent {
	readonly method: string;
	readonly path: string;
	readonly body: unknown;
}

/** What the fake server answers: a value, a code it fails with, or nothing, as with no connection. */
export type Answer =
	| { readonly ok: unknown }
	| { readonly status: number; readonly error: string }
	| { readonly offline: true };

/**
 * A session whose server answers each call with what `answer` gives for it, or leaves it pending
 * until the test resolves it, and records every call.
 */
export function fakeServer(answer: (call: Sent) => Answer | 'pending') {
	const sent: Sent[] = [];
	const pending: { readonly call: Sent; readonly settle: (answer: Answer) => void }[] = [];
	const settle = (
		answered: Answer,
		resolve: (value: never) => void,
		reject: (error: unknown) => void,
	): void => {
		if ('ok' in answered) resolve(answered.ok as never);
		else if ('offline' in answered) reject(new NetworkError());
		else reject(new ApiError(answered.status, { error: answered.error }));
	};
	const send = <Response, Code extends string>(
		request: ApiRequest<Response, Code>,
	): Promise<Response> => {
		const call: Sent = { method: request.method, path: request.path, body: request.body };
		sent.push(call);
		return new Promise<Response>((resolve, reject) => {
			const answered = answer(call);
			if (answered === 'pending') {
				pending.push({ call, settle: (late) => settle(late, resolve as never, reject) });
			} else {
				// Through the request's own parser, as the API client checks what comes.
				if ('ok' in answered) {
					try {
						resolve(request.parse(answered.ok));
					} catch (error) {
						reject(error);
					}
				} else settle(answered, resolve as never, reject);
			}
		});
	};
	return { send, sent, pending };
}

/** A step's answer, through the server. */
export const ok = (value: DailyStatus | DailyStep): Answer => ({ ok: value });
export const fail = (status: number, error: string): Answer => ({ status, error });
export const OFFLINE: Answer = { offline: true };

/** The grid's squares in drawn HTML, in order: how each is heard, and its mark, if any. */
export const squares = (html: string) =>
	[
		...html.matchAll(
			/<li class="square[^"]*">\s*<span[^>]*aria-label="([^"]+)"[^>]*>(.*?)<\/span>\s*<\/li>/gs,
		),
	].map(([, label, inside]) => ({
		label,
		mark: inside?.includes(CHECK_ICON) ? 'check' : inside?.includes(CLOSE_ICON) ? 'cross' : '',
	}));

/** The offer for the Activity's channel as `offer` says, for the table, today's not known yet. */
export function nightChannelOf(offer: ChannelOffer): NightChannel {
	const holds = <T>(state: T) => ({
		state,
		subscribe(run: (state: T) => void) {
			run(state);
			return () => {};
		},
	});
	return {
		channel: { ...holds(offer), ask() {}, open() {}, close() {} },
		daily: holds({ kind: 'unknown' }),
	};
}
